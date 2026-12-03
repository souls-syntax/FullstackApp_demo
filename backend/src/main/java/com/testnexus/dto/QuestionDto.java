package com.testnexus.dto;

import com.testnexus.entity.Question.Difficulty;
import com.testnexus.entity.Question.QuestionType;
import com.fasterxml.jackson.databind.JsonNode;

/**
 * Type-specific fields (options, examples, constraints, testCases, starterCode,
 * expectedOutput, schemaInfo, criteria, tags) are typed as raw JsonNode so the
 * frontend can send/receive whatever nested JSON shape it already uses
 * (see TestNexus src/data/data.json) without a rigid Java mirror on each side.
 * QuestionService converts JsonNode <-> the entity's TEXT/JSON string columns.
 */
public class QuestionDto {

    public static class Request {
        private QuestionType type;
        private String topic;
        private Difficulty difficulty;
        private int marks;

        // MCQ
        private String questionText;
        private JsonNode options;
        private Integer correctIndex;

        // CODING
        private String title;
        private String problemStatement;
        private JsonNode tags;
        private JsonNode examples;
        private JsonNode constraints;
        private JsonNode starterCode;
        private JsonNode testCases;

        // SQL
        private JsonNode expectedOutput;
        private JsonNode schemaInfo;
        private String seedDataSql;

        // WEBDEV
        private String starterHtml;
        private JsonNode criteria;

        public Request() {}
        public QuestionType getType() { return type; } public void setType(QuestionType t) { this.type = t; }
        public String getTopic() { return topic; } public void setTopic(String t) { this.topic = t; }
        public Difficulty getDifficulty() { return difficulty; } public void setDifficulty(Difficulty d) { this.difficulty = d; }
        public int getMarks() { return marks; } public void setMarks(int m) { this.marks = m; }
        public String getQuestionText() { return questionText; } public void setQuestionText(String s) { this.questionText = s; }
        public JsonNode getOptions() { return options; } public void setOptions(JsonNode s) { this.options = s; }
        public Integer getCorrectIndex() { return correctIndex; } public void setCorrectIndex(Integer i) { this.correctIndex = i; }
        public String getTitle() { return title; } public void setTitle(String s) { this.title = s; }
        public String getProblemStatement() { return problemStatement; } public void setProblemStatement(String s) { this.problemStatement = s; }
        public JsonNode getTags() { return tags; } public void setTags(JsonNode s) { this.tags = s; }
        public JsonNode getExamples() { return examples; } public void setExamples(JsonNode s) { this.examples = s; }
        public JsonNode getConstraints() { return constraints; } public void setConstraints(JsonNode s) { this.constraints = s; }
        public JsonNode getStarterCode() { return starterCode; } public void setStarterCode(JsonNode s) { this.starterCode = s; }
        public JsonNode getTestCases() { return testCases; } public void setTestCases(JsonNode s) { this.testCases = s; }
        public JsonNode getExpectedOutput() { return expectedOutput; } public void setExpectedOutput(JsonNode s) { this.expectedOutput = s; }
        public JsonNode getSchemaInfo() { return schemaInfo; } public void setSchemaInfo(JsonNode s) { this.schemaInfo = s; }
        public String getSeedDataSql() { return seedDataSql; } public void setSeedDataSql(String s) { this.seedDataSql = s; }
        public String getStarterHtml() { return starterHtml; } public void setStarterHtml(String s) { this.starterHtml = s; }
        public JsonNode getCriteria() { return criteria; } public void setCriteria(JsonNode s) { this.criteria = s; }
    }

    public static class Response {
        private Long id;
        private QuestionType type;
        private String topic;
        private Difficulty difficulty;
        private int marks;
        private String questionText;
        private JsonNode options;
        private Integer correctIndex;
        private String title;
        private String problemStatement;
        private JsonNode tags;
        private JsonNode examples;
        private JsonNode constraints;
        private JsonNode starterCode;
        private JsonNode testCases;
        private JsonNode expectedOutput;
        private JsonNode schemaInfo;
        private String seedDataSql;
        private String starterHtml;
        private JsonNode criteria;

        public Response() {}

        public static Builder builder() { return new Builder(); }
        public static class Builder {
            private final Response r = new Response();
            public Builder id(Long id) { r.id = id; return this; }
            public Builder type(QuestionType t) { r.type = t; return this; }
            public Builder topic(String t) { r.topic = t; return this; }
            public Builder difficulty(Difficulty d) { r.difficulty = d; return this; }
            public Builder marks(int m) { r.marks = m; return this; }
            public Builder questionText(String s) { r.questionText = s; return this; }
            public Builder options(JsonNode s) { r.options = s; return this; }
            public Builder correctIndex(Integer i) { r.correctIndex = i; return this; }
            public Builder title(String s) { r.title = s; return this; }
            public Builder problemStatement(String s) { r.problemStatement = s; return this; }
            public Builder tags(JsonNode s) { r.tags = s; return this; }
            public Builder examples(JsonNode s) { r.examples = s; return this; }
            public Builder constraints(JsonNode s) { r.constraints = s; return this; }
            public Builder starterCode(JsonNode s) { r.starterCode = s; return this; }
            public Builder testCases(JsonNode s) { r.testCases = s; return this; }
            public Builder expectedOutput(JsonNode s) { r.expectedOutput = s; return this; }
            public Builder schemaInfo(JsonNode s) { r.schemaInfo = s; return this; }
            public Builder seedDataSql(String s) { r.seedDataSql = s; return this; }
            public Builder starterHtml(String s) { r.starterHtml = s; return this; }
            public Builder criteria(JsonNode s) { r.criteria = s; return this; }
            public Response build() { return r; }
        }

        public Long getId() { return id; }
        public QuestionType getType() { return type; }
        public String getTopic() { return topic; }
        public Difficulty getDifficulty() { return difficulty; }
        public int getMarks() { return marks; }
        public String getQuestionText() { return questionText; }
        public JsonNode getOptions() { return options; }
        public void setOptions(JsonNode s) { this.options = s; }
        public Integer getCorrectIndex() { return correctIndex; }
        public void setCorrectIndex(Integer i) { this.correctIndex = i; }
        public String getTitle() { return title; }
        public String getProblemStatement() { return problemStatement; }
        public JsonNode getTags() { return tags; }
        public JsonNode getExamples() { return examples; }
        public JsonNode getConstraints() { return constraints; }
        public JsonNode getStarterCode() { return starterCode; }
        public JsonNode getTestCases() { return testCases; }
        public void setTestCases(JsonNode s) { this.testCases = s; }
        public JsonNode getExpectedOutput() { return expectedOutput; }
        public void setExpectedOutput(JsonNode s) { this.expectedOutput = s; }
        public JsonNode getSchemaInfo() { return schemaInfo; }
        public String getSeedDataSql() { return seedDataSql; }
        public String getStarterHtml() { return starterHtml; }
        public JsonNode getCriteria() { return criteria; }
    }
}
