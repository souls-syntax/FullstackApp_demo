package com.testnexus.service;

import com.testnexus.dto.QuestionDto;
import com.testnexus.entity.CodingMetadata;
import com.testnexus.entity.Question;
import com.testnexus.entity.Question.QuestionType;
import com.testnexus.entity.QuestionConstraint;
import com.testnexus.entity.QuestionExample;
import com.testnexus.entity.QuestionOption;
import com.testnexus.entity.QuestionTag;
import com.testnexus.entity.QuestionTestCase;
import com.testnexus.entity.SqlMetadata;
import com.testnexus.entity.User;
import com.testnexus.entity.WebMetadata;
import com.testnexus.repository.CodingMetadataRepository;
import com.testnexus.repository.QuestionConstraintRepository;
import com.testnexus.repository.QuestionExampleRepository;
import com.testnexus.repository.QuestionOptionRepository;
import com.testnexus.repository.QuestionRepository;
import com.testnexus.repository.QuestionTagRepository;
import com.testnexus.repository.QuestionTestCaseRepository;
import com.testnexus.repository.SqlMetadataRepository;
import com.testnexus.repository.WebMetadataRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class QuestionService {
    private final QuestionRepository questionRepository;
    private final QuestionOptionRepository questionOptionRepository;
    private final QuestionTagRepository questionTagRepository;
    private final QuestionExampleRepository questionExampleRepository;
    private final QuestionConstraintRepository questionConstraintRepository;
    private final QuestionTestCaseRepository questionTestCaseRepository;
    private final CodingMetadataRepository codingMetadataRepository;
    private final SqlMetadataRepository sqlMetadataRepository;
    private final WebMetadataRepository webMetadataRepository;
    private final ObjectMapper objectMapper;

    public QuestionService(QuestionRepository questionRepository, QuestionOptionRepository questionOptionRepository,
                           QuestionTagRepository questionTagRepository, QuestionExampleRepository questionExampleRepository,
                           QuestionConstraintRepository questionConstraintRepository, QuestionTestCaseRepository questionTestCaseRepository,
                           CodingMetadataRepository codingMetadataRepository, SqlMetadataRepository sqlMetadataRepository,
                           WebMetadataRepository webMetadataRepository, ObjectMapper objectMapper) {
        this.questionRepository = questionRepository;
        this.questionOptionRepository = questionOptionRepository;
        this.questionTagRepository = questionTagRepository;
        this.questionExampleRepository = questionExampleRepository;
        this.questionConstraintRepository = questionConstraintRepository;
        this.questionTestCaseRepository = questionTestCaseRepository;
        this.codingMetadataRepository = codingMetadataRepository;
        this.sqlMetadataRepository = sqlMetadataRepository;
        this.webMetadataRepository = webMetadataRepository;
        this.objectMapper = objectMapper;
    }

    public List<QuestionDto.Response> getAll() {
        return questionRepository.findAll().stream().map(this::toResponse).toList();
    }

    public List<QuestionDto.Response> getByType(QuestionType type) {
        return questionRepository.findByType(type).stream().map(this::toResponse).toList();
    }

    public List<QuestionDto.Response> search(QuestionType type, String topic) {
        if (type != null && topic != null && !topic.isBlank()) return questionRepository.findByTypeAndTopicContainingIgnoreCase(type, topic).stream().map(this::toResponse).toList();
        if (type != null) return getByType(type);
        if (topic != null && !topic.isBlank()) return questionRepository.findByTopicContainingIgnoreCase(topic).stream().map(this::toResponse).toList();
        return getAll();
    }

    public QuestionDto.Response getById(Long id) {
        Question q = questionRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("Question not found: " + id));
        return toResponseWithDetails(q);
    }

    public QuestionDto.Response create(QuestionDto.Request req, User author) {
        Question q = Question.builder()
                .type(req.getType()).topic(req.getTopic()).difficulty(req.getDifficulty()).marks(req.getMarks())
                .questionText(req.getQuestionText())
                .title(req.getTitle())
                .problemStatement(req.getProblemStatement())
                .createdBy(author).build();
        q = questionRepository.save(q);
        persistTypeSpecificFields(q, req);
        return toResponse(questionRepository.save(q));
    }

    public QuestionDto.Response update(Long id, QuestionDto.Request req) {
        Question q = findOrThrow(id);
        q.setTopic(req.getTopic()); q.setDifficulty(req.getDifficulty()); q.setMarks(req.getMarks());
        q.setQuestionText(req.getQuestionText());
        q.setTitle(req.getTitle());
        q.setProblemStatement(req.getProblemStatement());
        persistTypeSpecificFields(q, req);
        return toResponse(questionRepository.save(q));
    }

    public void delete(Long id) { questionRepository.delete(findOrThrow(id)); }

    private Question findOrThrow(Long id) {
        return questionRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("Question not found: " + id));
    }

    private void persistTypeSpecificFields(Question q, QuestionDto.Request req) {
        if (q.getType() == QuestionType.MCQ) {
            q.getOptions().clear();
            if (req.getOptions() != null && req.getOptions().isArray()) {
                List<JsonNode> nodes = new ArrayList<>();
                req.getOptions().forEach(nodes::add);
                for (int i = 0; i < nodes.size(); i++) {
                    QuestionOption opt = new QuestionOption();
                    opt.setQuestion(q);
                    opt.setOptionText(nodes.get(i).asText());
                    opt.setDisplayOrder(i);
                    opt.setCorrect(req.getCorrectIndex() != null && req.getCorrectIndex() == i);
                    q.getOptions().add(opt);
                }
            }
            q.getTags().clear();
            q.getExamples().clear();
            q.getConstraints().clear();
            q.getTestCases().clear();
            q.setCodingMetadata(null);
            q.setSqlMetadata(null);
            q.setWebMetadata(null);
        } else if (q.getType() == QuestionType.CODING) {
            q.getOptions().clear();
            q.getTags().clear();
            if (req.getTags() != null && req.getTags().isArray()) {
                List<JsonNode> nodes = new ArrayList<>();
                req.getTags().forEach(nodes::add);
                for (int i = 0; i < nodes.size(); i++) {
                    QuestionTag tag = new QuestionTag();
                    tag.setQuestion(q);
                    tag.setTag(nodes.get(i).asText());
                    q.getTags().add(tag);
                }
            }
            q.getExamples().clear();
            if (req.getExamples() != null && req.getExamples().isArray()) {
                List<JsonNode> nodes = new ArrayList<>();
                req.getExamples().forEach(nodes::add);
                for (int i = 0; i < nodes.size(); i++) {
                    JsonNode ex = nodes.get(i);
                    QuestionExample example = new QuestionExample();
                    example.setQuestion(q);
                    example.setInputText(ex.path("inp").asText(""));
                    example.setExpectedOutput(ex.path("out").asText(""));
                    example.setSortOrder(i);
                    q.getExamples().add(example);
                }
            }
            q.getConstraints().clear();
            if (req.getConstraints() != null && req.getConstraints().isArray()) {
                List<JsonNode> nodes = new ArrayList<>();
                req.getConstraints().forEach(nodes::add);
                for (int i = 0; i < nodes.size(); i++) {
                    QuestionConstraint constraint = new QuestionConstraint();
                    constraint.setQuestion(q);
                    constraint.setConstraintText(nodes.get(i).asText(""));
                    constraint.setSortOrder(i);
                    q.getConstraints().add(constraint);
                }
            }
            q.getTestCases().clear();
            if (req.getTestCases() != null && req.getTestCases().isArray()) {
                List<JsonNode> nodes = new ArrayList<>();
                req.getTestCases().forEach(nodes::add);
                for (int i = 0; i < nodes.size(); i++) {
                    JsonNode tc = nodes.get(i);
                    QuestionTestCase testCase = new QuestionTestCase();
                    testCase.setQuestion(q);
                    testCase.setInputText(tc.path("inp").asText(""));
                    testCase.setExpectedOutput(tc.path("exp").asText(""));
                    testCase.setHidden(tc.path("hidden").asBoolean(false));
                    testCase.setSortOrder(i);
                    testCase.setWeight(1.0);
                    q.getTestCases().add(testCase);
                }
            }
            CodingMetadata cm = codingMetadataRepository.findByQuestionId(q.getId()).orElse(null);
            if (cm == null) {
                cm = new CodingMetadata();
                cm.setQuestion(q);
                cm.setLanguage("java");
                cm.setTimeLimitMs(5000);
                cm.setMemoryLimitMb(256);
                cm.setAllowedLibraries("");
                cm.setCompileCommand("");
                cm.setRunCommand("");
                cm.setJudge0LanguageId(62);
            }
            try {
                cm.setStarterCode(req.getStarterCode() != null ? objectMapper.writeValueAsString(req.getStarterCode()) : null);
            } catch (Exception e) {
                cm.setStarterCode(null);
            }
            q.setCodingMetadata(cm);
            q.setSqlMetadata(null);
            q.setWebMetadata(null);
        } else if (q.getType() == QuestionType.SQL) {
            q.getOptions().clear();
            q.getTags().clear();
            q.getExamples().clear();
            q.getConstraints().clear();
            q.getTestCases().clear();
            q.setCodingMetadata(null);
            SqlMetadata sm = sqlMetadataRepository.findByQuestionId(q.getId()).orElse(null);
            if (sm == null) {
                sm = new SqlMetadata();
                sm.setQuestion(q);
                sm.setQueryTimeoutSeconds(30);
                sm.setMaxRowsReturned(1000);
                sm.setRestrictedStatements("");
            }
            try {
                sm.setExpectedOutputJson(req.getExpectedOutput() != null ? objectMapper.writeValueAsString(req.getExpectedOutput()) : null);
                sm.setSchemaDefinition(req.getSchemaInfo() != null ? objectMapper.writeValueAsString(req.getSchemaInfo()) : null);
            } catch (Exception e) {
                sm.setExpectedOutputJson(null);
                sm.setSchemaDefinition(null);
            }
            sm.setSeedDataSql(req.getSeedDataSql());
            q.setSqlMetadata(sm);
            q.setWebMetadata(null);
        } else if (q.getType() == QuestionType.WEBDEV) {
            q.getOptions().clear();
            q.getTags().clear();
            q.getExamples().clear();
            q.getConstraints().clear();
            q.getTestCases().clear();
            q.setCodingMetadata(null);
            q.setSqlMetadata(null);
            WebMetadata wm = webMetadataRepository.findByQuestionId(q.getId()).orElse(null);
            if (wm == null) {
                wm = new WebMetadata();
                wm.setQuestion(q);
                wm.setEvaluationType("static");
                wm.setStarterCss("");
                wm.setStarterJs("");
                wm.setPreviewUrl("");
                wm.setMaxFileSizeBytes(0L);
                wm.setAllowedFileTypes("");
            }
            wm.setStarterHtml(req.getStarterHtml());
            try {
                wm.setRubricJson(req.getCriteria() != null ? objectMapper.writeValueAsString(req.getCriteria()) : null);
            } catch (Exception e) {
                wm.setRubricJson(null);
            }
            q.setWebMetadata(wm);
        }
    }

    public QuestionDto.Response toResponse(Question q) {
        return QuestionDto.Response.builder()
                .id(q.getId()).type(q.getType()).topic(q.getTopic()).difficulty(q.getDifficulty()).marks(q.getMarks())
                .questionText(q.getQuestionText())
                .title(q.getTitle())
                .problemStatement(q.getProblemStatement())
                .build();
    }

    public QuestionDto.Response toResponseWithDetails(Question q) {
        QuestionDto.Response.Builder builder = QuestionDto.Response.builder()
                .id(q.getId()).type(q.getType()).topic(q.getTopic()).difficulty(q.getDifficulty()).marks(q.getMarks())
                .questionText(q.getQuestionText());

        if (q.getType() == QuestionType.MCQ) {
            List<QuestionOption> options = questionOptionRepository.findByQuestionIdOrderById(q.getId());
            builder.options(objectMapper.valueToTree(options.stream()
                    .map(o -> o.getOptionText())
                    .collect(Collectors.toList())));
            List<QuestionOption> correctOpts = questionOptionRepository.findByQuestionIdAndCorrectTrueOrderById(q.getId());
            if (!correctOpts.isEmpty()) {
                long correctIdx = options.stream().filter(o -> o.isCorrect()).findFirst().map(o -> options.indexOf(o)).orElse(0);
                builder.correctIndex((int) correctIdx);
            }
        } else if (q.getType() == QuestionType.CODING || q.getType() == QuestionType.SQL || q.getType() == QuestionType.WEBDEV) {
            builder.title(q.getTitle() != null ? q.getTitle() : "")
                    .problemStatement(q.getProblemStatement() != null ? q.getProblemStatement() : "");
            if (q.getType() == QuestionType.CODING) {
                List<QuestionTag> tags = questionTagRepository.findByQuestionId(q.getId());
                builder.tags(objectMapper.valueToTree(tags.stream().map(QuestionTag::getTag).collect(Collectors.toList())));
                List<QuestionExample> examples = questionExampleRepository.findByQuestionIdOrderBySortOrder(q.getId());
                builder.examples(objectMapper.valueToTree(examples.stream()
                        .map(e -> Map.of("inp", e.getInputText(), "out", e.getExpectedOutput()))
                        .collect(Collectors.toList())));
                List<QuestionConstraint> constraints = questionConstraintRepository.findByQuestionIdOrderBySortOrder(q.getId());
                builder.constraints(objectMapper.valueToTree(constraints.stream()
                        .map(c -> c.getConstraintText())
                        .collect(Collectors.toList())));
                List<QuestionTestCase> testCases = questionTestCaseRepository.findByQuestionIdOrderBySortOrder(q.getId());
                builder.testCases(objectMapper.valueToTree(testCases.stream()
                        .map(tc -> Map.of("inp", tc.getInputText(), "exp", tc.getExpectedOutput(), "hidden", tc.isHidden()))
                        .collect(Collectors.toList())));
                CodingMetadata cm = codingMetadataRepository.findByQuestionId(q.getId()).orElse(null);
                if (cm != null) {
                    try {
                        builder.starterCode(cm.getStarterCode() != null ? objectMapper.readTree(cm.getStarterCode()) : null);
                    } catch (Exception e) {
                        builder.starterCode(null);
                    }
                }
            } else if (q.getType() == QuestionType.SQL) {
                SqlMetadata sm = sqlMetadataRepository.findByQuestionId(q.getId()).orElse(null);
                if (sm != null) {
                    try {
                        builder.expectedOutput(sm.getExpectedOutputJson() != null ? objectMapper.readTree(sm.getExpectedOutputJson()) : objectMapper.valueToTree(List.of()));
                        builder.schemaInfo(sm.getSchemaDefinition() != null ? objectMapper.readTree(sm.getSchemaDefinition()) : objectMapper.valueToTree(Map.of()));
                    } catch (Exception e) {
                        builder.expectedOutput(objectMapper.valueToTree(List.of()));
                        builder.schemaInfo(objectMapper.valueToTree(Map.of()));
                    }
                    builder.seedDataSql(sm.getSeedDataSql());
                }
            } else if (q.getType() == QuestionType.WEBDEV) {
                WebMetadata wm = webMetadataRepository.findByQuestionId(q.getId()).orElse(null);
                if (wm != null) {
                    builder.starterHtml(wm.getStarterHtml());
                    try {
                        builder.criteria(wm.getRubricJson() != null ? objectMapper.readTree(wm.getRubricJson()) : objectMapper.valueToTree(List.of()));
                    } catch (Exception e) {
                        builder.criteria(objectMapper.valueToTree(List.of()));
                    }
                }
            }
        }
        return builder.build();
    }

    public QuestionDto.Response toStudentResponse(Question q) {
        QuestionDto.Response r = toResponseWithDetails(q);
        r.setCorrectIndex(null);
        return r;
    }

    public QuestionDto.Response stripForStudent(QuestionDto.Response r) {
        return r;
    }
}
