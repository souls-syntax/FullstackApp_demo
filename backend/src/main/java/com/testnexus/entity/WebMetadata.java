package com.testnexus.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "web_metadata")
public class WebMetadata {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false, unique = true)
    private Question question;

    @Column(name = "starter_html", columnDefinition = "TEXT")
    private String starterHtml;

    @Column(name = "starter_css", columnDefinition = "TEXT")
    private String starterCss;

    @Column(name = "starter_js", columnDefinition = "TEXT")
    private String starterJs;

    @Column(name = "evaluation_type", nullable = false)
    private String evaluationType;

    @Column(name = "rubric_json", columnDefinition = "TEXT")
    private String rubricJson;

    @Column(name = "preview_url", columnDefinition = "TEXT")
    private String previewUrl;

    @Column(name = "max_file_size_bytes")
    private Long maxFileSizeBytes;

    @Column(name = "allowed_file_types", columnDefinition = "TEXT")
    private String allowedFileTypes;

    public WebMetadata() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Question getQuestion() { return question; }
    public void setQuestion(Question question) { this.question = question; }
    public String getStarterHtml() { return starterHtml; }
    public void setStarterHtml(String starterHtml) { this.starterHtml = starterHtml; }
    public String getStarterCss() { return starterCss; }
    public void setStarterCss(String starterCss) { this.starterCss = starterCss; }
    public String getStarterJs() { return starterJs; }
    public void setStarterJs(String starterJs) { this.starterJs = starterJs; }
    public String getEvaluationType() { return evaluationType; }
    public void setEvaluationType(String evaluationType) { this.evaluationType = evaluationType; }
    public String getRubricJson() { return rubricJson; }
    public void setRubricJson(String rubricJson) { this.rubricJson = rubricJson; }
    public String getPreviewUrl() { return previewUrl; }
    public void setPreviewUrl(String previewUrl) { this.previewUrl = previewUrl; }
    public Long getMaxFileSizeBytes() { return maxFileSizeBytes; }
    public void setMaxFileSizeBytes(Long maxFileSizeBytes) { this.maxFileSizeBytes = maxFileSizeBytes; }
    public String getAllowedFileTypes() { return allowedFileTypes; }
    public void setAllowedFileTypes(String allowedFileTypes) { this.allowedFileTypes = allowedFileTypes; }
}