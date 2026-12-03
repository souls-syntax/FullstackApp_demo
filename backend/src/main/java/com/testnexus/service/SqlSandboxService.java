package com.testnexus.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.sql.*;
import java.util.*;
import java.util.regex.Pattern;

// Per-request SQL sandbox: seeds a disposable H2 instance from a question's seedDataSql,
// blocks destructive statements, and executes the student's query for real grading/preview.
@Service
public class SqlSandboxService {
    private static final Logger log = LoggerFactory.getLogger(SqlSandboxService.class);
    private static final int MAX_ROWS = 100;

    // Read-only queries only — seedDataSql (DDL/DML) is faculty-authored and trusted, so it
    // isn't checked; only the student's submitted query passes through this filter.
    private static final Pattern BLOCKED_STATEMENT = Pattern.compile( 
        "\\b(DROP|DELETE|TRUNCATE|CREATE|ALTER|INSERT|UPDATE|GRANT|REVOKE|EXEC|EXECUTE|CALL|MERGE|REPLACE)\\b", Pattern.CASE_INSENSITIVE
    );
    
    private static final Pattern WHITESPACE = Pattern.compile("\\s+");

    private final ObjectMapper objectMapper;

    public SqlSandboxService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public record SqlResult(List<Map<String, Object>> rows, String error) {
        public static SqlResult ofError(String message) { return new SqlResult(List.of(), message); }
    }

    // Runs a query against a fresh sandbox seeded from seedDataSql — shared by live "Run
    // Query" preview and server-side grading.
    public SqlResult run(String seedDataSql, String studentQuery) {
        if (studentQuery == null || studentQuery.isBlank())
            return SqlResult.ofError("No query provided.");
        if (BLOCKED_STATEMENT.matcher(studentQuery).find())
            return SqlResult.ofError("Only SELECT queries are allowed in this sandbox.");

        String dbName = "sqlgrade_" + UUID.randomUUID().toString().replace("-", "");
        // Unique per-request DB name, torn down immediately on connection close.
        String url = "jdbc:h2:mem:" + dbName + ";DB_CLOSE_DELAY=0;MODE=MySQL";
        try (Connection conn = DriverManager.getConnection(url, "sa", "")) {
            if (seedDataSql != null && !seedDataSql.isBlank()) {
                try (Statement setup = conn.createStatement()) {
                    for (String stmt : splitStatements(seedDataSql)) setup.execute(stmt);
                }
            }
            try (Statement query = conn.createStatement();
                 ResultSet rs = query.executeQuery(studentQuery)) {
                return new SqlResult(toRows(rs), null);
            }
        } catch (SQLException e) {
            log.debug("SQL sandbox execution failed: {}", e.getMessage());
            return SqlResult.ofError(e.getMessage());
        }
    }

    // Runs the query and grades it against expectedOutput — used by GradingService.
    // Returns a SqlGrade with partial score support.
    public SqlGrade grade(String seedDataSql, String expectedOutputJson, String studentQuery) {
        SqlResult result = run(seedDataSql, studentQuery);
        if (result.error() != null) return new SqlGrade(0, 0, false, result.error());
        List<Map<String, Object>> expected = parseExpected(expectedOutputJson);
        if (expected.isEmpty()) return new SqlGrade(0, 0, false, "No expected output defined");
        RowComparison comparison = compareRows(result.rows(), expected);
        return new SqlGrade(comparison.matchedRows, expected.size(), comparison.allMatch, null);
    }

    public record SqlGrade(int matchedRows, int totalRows, boolean allMatch, String error) {}

    private List<Map<String, Object>> parseExpected(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return objectMapper.readValue(json, new TypeReference<List<Map<String, Object>>>() {});
        } catch (Exception e) {
            log.warn("Failed to parse expectedOutput for SQL grading: {}", e.getMessage());
            return List.of();
        }
    }

    // Robust row comparison: order-insensitive, type-tolerant (integer 1 == double 1.0),
    // case-insensitive for strings. Returns how many rows matched and whether all matched.
    private RowComparison compareRows(List<Map<String, Object>> actual, List<Map<String, Object>> expected) {
        if (actual.isEmpty() && expected.isEmpty()) return new RowComparison(0, 0, true);
        if (actual.isEmpty()) return new RowComparison(0, expected.size(), false);
        if (expected.isEmpty()) return new RowComparison(0, 0, false);

        List<Map<String, Object>> remainingExpected = new ArrayList<>(expected);
        int matched = 0;

        for (Map<String, Object> actualRow : actual) {
            for (int i = 0; i < remainingExpected.size(); i++) {
                if (rowsMatch(actualRow, remainingExpected.get(i))) {
                    remainingExpected.remove(i);
                    matched++;
                    break;
                }
            }
        }

        boolean allMatch = matched == expected.size() && remainingExpected.isEmpty();
        return new RowComparison(matched, expected.size(), allMatch);
    }

    private boolean rowsMatch(Map<String, Object> rowA, Map<String, Object> rowB) {
        if (rowA.size() != rowB.size()) return false;
        for (Map.Entry<String, Object> entry : rowA.entrySet()) {
            String lowerKey = entry.getKey().toLowerCase(Locale.ROOT);
            Object valB = null;
            for (Map.Entry<String, Object> eB : rowB.entrySet()) {
                if (eB.getKey().toLowerCase(Locale.ROOT).equals(lowerKey)) { valB = eB.getValue(); break; }
            }
            if (!valuesMatch(entry.getValue(), valB)) return false;
        }
        return true;
    }

    private boolean valuesMatch(Object a, Object b) {
        if (a == null && b == null) return true;
        if (a == null || b == null) return false;
        // Numeric comparison: treat integer and double as equivalent when values are equal
        if (a instanceof Number && b instanceof Number) {
            double da = ((Number) a).doubleValue();
            double db = ((Number) b).doubleValue();
            // For integer-valued numbers, compare as longs to avoid floating point issues
            if (isWholeNumber(da) && isWholeNumber(db)) {
                return ((Number) a).longValue() == ((Number) b).longValue();
            }
            return Math.abs(da - db) < 0.0001;
        }
        // String comparison: normalize whitespace (collapse runs, trim) and compare case-insensitively
        String sa = normalizeSqlString(a.toString());
        String sb = normalizeSqlString(b.toString());
        return sa.equalsIgnoreCase(sb);
    }

    private String normalizeSqlString(String s) {
        if (s == null) return "";
        return WHITESPACE.matcher(s.trim()).replaceAll(" ");
    }

    private boolean isWholeNumber(double d) {
        return d == Math.floor(d) && !Double.isInfinite(d);
    }

    private List<Map<String, Object>> toRows(ResultSet rs) throws SQLException {
        ResultSetMetaData meta = rs.getMetaData();
        int cols = meta.getColumnCount();
        List<Map<String, Object>> rows = new ArrayList<>();
        while (rs.next() && rows.size() < MAX_ROWS) {
            Map<String, Object> row = new LinkedHashMap<>();
            for (int i = 1; i <= cols; i++) row.put(meta.getColumnLabel(i), rs.getObject(i));
            rows.add(row);
        }
        return rows;
    }

    // Statement split on ';' — fine for trusted, faculty-authored seedDataSql.
    private List<String> splitStatements(String sql) {
        return Arrays.stream(sql.split(";"))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }

    private record RowComparison(int matchedRows, int totalExpected, boolean allMatch) {}
}