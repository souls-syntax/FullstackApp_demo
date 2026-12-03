package com.testnexus.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "coding_metadata")
public class CodingMetadata {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false, unique = true)
    private Question question;

    @Column(name = "language", nullable = false)
    private String language;

    @Column(name = "starter_code", columnDefinition = "TEXT")
    private String starterCode;

    @Column(name = "time_limit_ms", nullable = false)
    private int timeLimitMs;

    @Column(name = "memory_limit_mb", nullable = false)
    private int memoryLimitMb;

    @Column(name = "allowed_libraries", columnDefinition = "TEXT")
    private String allowedLibraries;

    @Column(name = "compile_command", columnDefinition = "TEXT")
    private String compileCommand;

    @Column(name = "run_command", columnDefinition = "TEXT")
    private String runCommand;

    @Column(name = "judge0_language_id")
    private Integer judge0LanguageId;

    public CodingMetadata() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Question getQuestion() { return question; }
    public void setQuestion(Question question) { this.question = question; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getStarterCode() { return starterCode; }
    public void setStarterCode(String starterCode) { this.starterCode = starterCode; }
    public int getTimeLimitMs() { return timeLimitMs; }
    public void setTimeLimitMs(int timeLimitMs) { this.timeLimitMs = timeLimitMs; }
    public int getMemoryLimitMb() { return memoryLimitMb; }
    public void setMemoryLimitMb(int memoryLimitMb) { this.memoryLimitMb = memoryLimitMb; }
    public String getAllowedLibraries() { return allowedLibraries; }
    public void setAllowedLibraries(String allowedLibraries) { this.allowedLibraries = allowedLibraries; }
    public String getCompileCommand() { return compileCommand; }
    public void setCompileCommand(String compileCommand) { this.compileCommand = compileCommand; }
    public String getRunCommand() { return runCommand; }
    public void setRunCommand(String runCommand) { this.runCommand = runCommand; }
    public Integer getJudge0LanguageId() { return judge0LanguageId; }
    public void setJudge0LanguageId(Integer judge0LanguageId) { this.judge0LanguageId = judge0LanguageId; }
}