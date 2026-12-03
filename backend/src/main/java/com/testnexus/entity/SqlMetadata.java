package com.testnexus.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "sql_metadata")
public class SqlMetadata {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false, unique = true)
    private Question question;

    @Column(name = "schema_definition", columnDefinition = "TEXT")
    private String schemaDefinition;

    @Column(name = "seed_data_sql", columnDefinition = "TEXT")
    private String seedDataSql;

    @Column(name = "expected_output_json", columnDefinition = "TEXT")
    private String expectedOutputJson;

    @Column(name = "restricted_statements", columnDefinition = "TEXT")
    private String restrictedStatements;

    @Column(name = "query_timeout_seconds", nullable = false)
    private int queryTimeoutSeconds;

    @Column(name = "max_rows_returned", nullable = false)
    private int maxRowsReturned;

    public SqlMetadata() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Question getQuestion() { return question; }
    public void setQuestion(Question question) { this.question = question; }
    public String getSchemaDefinition() { return schemaDefinition; }
    public void setSchemaDefinition(String schemaDefinition) { this.schemaDefinition = schemaDefinition; }
    public String getSeedDataSql() { return seedDataSql; }
    public void setSeedDataSql(String seedDataSql) { this.seedDataSql = seedDataSql; }
    public String getExpectedOutputJson() { return expectedOutputJson; }
    public void setExpectedOutputJson(String expectedOutputJson) { this.expectedOutputJson = expectedOutputJson; }
    public String getRestrictedStatements() { return restrictedStatements; }
    public void setRestrictedStatements(String restrictedStatements) { this.restrictedStatements = restrictedStatements; }
    public int getQueryTimeoutSeconds() { return queryTimeoutSeconds; }
    public void setQueryTimeoutSeconds(int queryTimeoutSeconds) { this.queryTimeoutSeconds = queryTimeoutSeconds; }
    public int getMaxRowsReturned() { return maxRowsReturned; }
    public void setMaxRowsReturned(int maxRowsReturned) { this.maxRowsReturned = maxRowsReturned; }
}