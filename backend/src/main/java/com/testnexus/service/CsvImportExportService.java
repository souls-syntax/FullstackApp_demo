package com.testnexus.service;

import com.testnexus.entity.User;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Map;

@Service
public class CsvImportExportService {

    public CsvImportExportService() {
    }

    public List<Map<String, String>> parseCsvUsers(String csvContent) {
        List<Map<String, String>> rows = new java.util.ArrayList<>();
        String[] lines = csvContent.split("\n");
        if (lines.length < 2) return rows;
        String[] headers = lines[0].split(",");
        for (int i = 1; i < lines.length; i++) {
            String[] values = lines[i].split(",");
            if (values.length < headers.length) continue;
            Map<String, String> row = new java.util.LinkedHashMap<>();
            for (int j = 0; j < headers.length; j++) {
                row.put(headers[j].trim(), j < values.length ? values[j].trim() : "");
            }
            rows.add(row);
        }
        return rows;
    }

    public String exportUsersCsv(List<User> users) {
        StringBuilder sb = new StringBuilder();
        sb.append("id,name,email,role,branch,roll,dept,subject\n");
        for (User u : users) {
            sb.append(u.getId()).append(",")
              .append(escapeCsv(u.getName())).append(",")
              .append(escapeCsv(u.getEmail())).append(",")
              .append(u.getRole().name()).append(",")
              .append(escapeCsv(u.getBranch())).append(",")
              .append(escapeCsv(u.getRoll())).append(",")
              .append(escapeCsv(u.getDept())).append(",")
              .append(escapeCsv(u.getSubject())).append("\n");
        }
        return sb.toString();
    }

    public String exportResultsCsv(List<Object[]> results) {
        StringBuilder sb = new StringBuilder();
        sb.append("studentName,examTitle,totalScore,maxScore,percentage,grade,passed,submittedAt\n");
        for (Object[] row : results) {
            sb.append(escapeCsv(String.valueOf(row[0]))).append(",")
              .append(escapeCsv(String.valueOf(row[1]))).append(",")
              .append(row[2]).append(",")
              .append(row[3]).append(",")
              .append(row[4]).append(",")
              .append(escapeCsv(String.valueOf(row[5]))).append(",")
              .append(row[6]).append(",")
              .append(row[7]).append("\n");
        }
        return sb.toString();
    }

    private String escapeCsv(String value) {
        if (value == null) return "";
        if (value.contains(",") || value.contains("\"") || value.contains("\n")) {
            return "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }
}