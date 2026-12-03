package com.testnexus.service;

import com.testnexus.entity.Question;
import com.testnexus.entity.QuestionTestCase;
import com.testnexus.repository.QuestionRepository;
import jakarta.persistence.EntityNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import java.util.regex.Pattern;

@Service
public class Judge0Service {
    private static final Logger log = LoggerFactory.getLogger(Judge0Service.class);
    private final WebClient.Builder webClientBuilder;
    private final QuestionRepository questionRepository;

    @Value("${judge0.base-url:https://ce.judge0.com}") private String judge0BaseUrl;

    public Judge0Service(WebClient.Builder webClientBuilder, QuestionRepository questionRepository) {
        this.webClientBuilder = webClientBuilder; this.questionRepository = questionRepository;
    }

    public record JudgeResponse(int passed, int total, List<TestResult> results, String error) {}
    public record TestResult(boolean passed, String input, String expectedOutput, String actualOutput, String error, Integer statusId, String statusDescription, boolean hidden) {}

    public JudgeResponse runCode(Long questionId, String sourceCode, int languageId) {
        Question question = questionRepository.findById(questionId).orElseThrow(() -> new EntityNotFoundException("Question not found: " + questionId));
        List<QuestionTestCase> testCases = question.getTestCases();
        if (testCases == null || testCases.isEmpty()) return new JudgeResponse(0, 0, List.of(), "No test cases defined");
        List<TestResult> results = new ArrayList<>();
        int passed = 0;
        for (QuestionTestCase tc : testCases) {
            TestResult result = submitAndPoll(sourceCode, languageId, tc.getInputText(), tc.getExpectedOutput());
            results.add(new TestResult(result.passed(), result.input(), result.expectedOutput(), result.actualOutput(), result.error(), result.statusId(), result.statusDescription(), tc.isHidden()));
            if (result.passed()) passed++;
        }
        return new JudgeResponse(passed, testCases.size(), results, null);
    }

    public JudgeResponse runCodeForGrading(Long questionId, String sourceCode, int languageId) {
        return runCode(questionId, sourceCode, languageId);
    }

    private String prepareSourceCode(String sourceCode, int languageId, String input) {
        // Java
        if (languageId == 62 && sourceCode.contains("class Solution")) {
            return """
                    import java.io.*;
                    public class Main {
                        public static void main(String[] args) throws Exception {

                            BufferedReader br = new BufferedReader(new InputStreamReader(System.in));

                            int nums = Integer.parseInt(br.readLine());

                            Solution s = new Solution();

                            System.out.print(s.solution(nums));
                        }
                    }
                    """
                    + "\n"
                    + sourceCode;
        }
        return sourceCode;
    }

    private TestResult submitAndPoll(String sourceCode, int languageId, String input, String expectedOutput) {
        WebClient client = webClientBuilder.baseUrl(judge0BaseUrl)
                .defaultHeader("Content-Type", "application/json").build();

        try {
            Map<String, Object> submission = new HashMap<>();
            // Judge0 CE documented param when using base64: provide base64-encoded strings and set base64_encoded=true in query
            // submission.put("source_code", Base64.getEncoder().encodeToString(sourceCode.getBytes(StandardCharsets.UTF_8)));
            String finalSource = prepareSourceCode(sourceCode, languageId, input);
            submission.put( "source_code", Base64.getEncoder().encodeToString(finalSource.getBytes(StandardCharsets.UTF_8)));
            submission.put("language_id", languageId);
            if (input != null && !input.isBlank()) submission.put("stdin", Base64.getEncoder().encodeToString(input.getBytes(StandardCharsets.UTF_8)));

            Map<?, ?> submitResponse = client.post()
                    .uri("/submissions?base64_encoded=true&wait=false")
                    .bodyValue(submission)
                    .retrieve()
                    .bodyToMono(Map.class)
                    .block(Duration.ofSeconds(10));
            if (submitResponse == null || !submitResponse.containsKey("token")) {
                return new TestResult(false, input, expectedOutput, "", "Submission failed (no token)", null, "submission_failed", false);
            }
            String token = (String) submitResponse.get("token");
            // poll
            String pollUri = "/submissions/" + token + "?base64_encoded=true&fields=stdout,stderr,compile_output,status,time,memory,token";
            final int maxAttempts = 30;
            for (int attempt = 0; attempt < maxAttempts; attempt++) {
                Thread.sleep(800);
                Map<?, ?> result = client.get().uri(pollUri).retrieve().bodyToMono(Map.class).block(Duration.ofSeconds(10));
                if (result == null) continue;
                Map<?, ?> statusMap = (Map<?, ?>) result.get("status");
                if (statusMap == null) continue;
                Integer statusId = statusMap.get("id") instanceof Number ? ((Number) statusMap.get("id")).intValue() : null;
                String statusDesc = statusMap.get("description") != null ? statusMap.get("description").toString() : null;
                // status id: 1 queue, 2 processing, >=3 finished (accepted/wrong/CE/TLE...)
                if (statusId != null && statusId <= 2) {
                    continue; // still running
                }
                String actualOutput = decodeBase64Field(result, "stdout");
                String stderr = decodeBase64Field(result, "stderr");
                String compileOut = decodeBase64Field(result, "compile_output");
                // normalize actualOutput
                String normalizedActual = actualOutput == null ? "" : normalizeOutput(actualOutput);
                String normalizedExpected = expectedOutput == null ? "" : normalizeOutput(expectedOutput);
                boolean passed = false;
                String error = null;

                // Use status description first to detect CE / RTE / TLE / MLE
                if (statusDesc != null) {
                    String sd = statusDesc.toLowerCase();
                    if (sd.contains("accepted") || sd.contains("success") || sd.contains("ok")) {
                        // treat accepted as pass; but also compare outputs when expected is provided
                        if (expectedOutput != null && !expectedOutput.isBlank()) {
                            passed = compareOutputs(normalizedExpected, normalizedActual);
                            if (!passed) error = "Wrong Answer";
                        } else {
                            passed = true;
                        }
                    } else if (sd.contains("compilation") || sd.contains("compile")) {
                        error = "Compilation Error: " + safeFirstLine(compileOut);
                    } else if (sd.contains("runtime") || sd.contains("runtime error") || sd.contains("stderr")) {
                        error = "Runtime Error: " + safeFirstLine(stderr);
                    } else if (sd.contains("time") || sd.contains("time limit")) {
                        error = "Time Limit Exceeded";
                    } else if (sd.contains("memory")) {
                        error = "Memory Limit Exceeded";
                    } else if (sd.contains("wrong") || sd.contains("wrong answer") || sd.contains("failed")) {
                        // fallback: compare outputs
                        if (expectedOutput != null && !expectedOutput.isBlank()) {
                            passed = compareOutputs(normalizedExpected, normalizedActual);
                            if (!passed) error = "Wrong Answer";
                        }
                    } else {
                        // unknown status description -> try comparing outputs if available
                        if (expectedOutput != null && !expectedOutput.isBlank()) {
                            passed = compareOutputs(normalizedExpected, normalizedActual);
                            if (!passed) error = "Wrong Answer";
                        }
                    }
                } else {
                    // no status description -> compare outputs
                    if (expectedOutput != null && !expectedOutput.isBlank()) {
                        passed = compareOutputs(normalizedExpected, normalizedActual);
                        if (!passed) error = "Wrong Answer";
                    }
                }

                return new TestResult(passed, input, expectedOutput, normalizedActual, error, statusId, statusDesc, false);
            }
            return new TestResult(false, input, expectedOutput, "", "Execution timeout while polling", null, "timeout", false);
        } catch (Exception e) {
            log.error("Judge0 error: {}", e.getMessage(), e);
            return new TestResult(false, input, expectedOutput, "", e.getMessage(), null, "exception", false);
        }
    }

    private String safeFirstLine(String s) {
        if (s == null) return "";
        String[] lines = s.split("\\r?\\n");
        return lines.length > 0 ? lines[0] : s;
    }

    private String decodeBase64Field(Map<?, ?> map, String field) {
        Object value = map.get(field);
        if (value == null) return null;
        String raw = value.toString().trim();
        try {
            byte[] decoded = Base64.getDecoder().decode(raw);
            return new String(decoded, StandardCharsets.UTF_8);
        } catch (IllegalArgumentException iae) {
            // not base64 or already decoded
            return raw;
        } catch (Exception e) {
            return raw;
        }
    }

    private static final Pattern WHITESPACE = Pattern.compile("\\s+");
    private String normalizeOutput(String s) {
        if (s == null) return "";
        // replace CRLF, multiple whitespace with single space, trim
        String collapsed = WHITESPACE.matcher(s.replace("\r", "")).replaceAll(" ").trim();
        return collapsed;
    }

    private boolean compareOutputs(String expected, String actual) {
        if (expected == null) expected = "";
        if (actual == null) actual = "";
        // exact match after normalization
        return expected.equals(actual);
    }
}
