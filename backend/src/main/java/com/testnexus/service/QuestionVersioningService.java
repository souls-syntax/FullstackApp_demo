package com.testnexus.service;

import com.testnexus.entity.Question;
import com.testnexus.entity.QuestionVersion;
import com.testnexus.entity.User;
import com.testnexus.repository.QuestionVersionRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class QuestionVersioningService {
    private final QuestionVersionRepository questionVersionRepository;

    public QuestionVersioningService(QuestionVersionRepository questionVersionRepository) {
        this.questionVersionRepository = questionVersionRepository;
    }

    @Transactional
    public QuestionVersion createVersion(Question question, User actor) {
        QuestionVersion version = new QuestionVersion();
        version.setQuestion(question);
        version.setVersionNumber(getNextVersionNumber(question.getId()));
        version.setCreatedBy(actor.getId());
        version.setCreatedByName(actor.getName());
        version.setSnapshot(serializeQuestion(question));
        version.setCreatedAt(LocalDateTime.now());
        return questionVersionRepository.save(version);
    }

    @Transactional
    public QuestionVersion rollback(Question question, int versionNumber, User actor) {
        QuestionVersion targetVersion = questionVersionRepository.findByQuestionIdAndVersionNumber(question.getId(), versionNumber)
                .orElseThrow(() -> new EntityNotFoundException("Version not found: " + versionNumber));
        QuestionVersion newVersion = new QuestionVersion();
        newVersion.setQuestion(question);
        newVersion.setVersionNumber(getNextVersionNumber(question.getId()));
        newVersion.setCreatedBy(actor.getId());
        newVersion.setCreatedByName(actor.getName());
        newVersion.setSnapshot(targetVersion.getSnapshot());
        newVersion.setCreatedAt(LocalDateTime.now());
        return questionVersionRepository.save(newVersion);
    }

    public List<QuestionVersion> getVersions(Long questionId) {
        return questionVersionRepository.findByQuestionIdOrderByIdDesc(questionId);
    }

    public QuestionVersion getVersion(Long questionId, int versionNumber) {
        return questionVersionRepository.findByQuestionIdAndVersionNumber(questionId, versionNumber)
                .orElseThrow(() -> new EntityNotFoundException("Version not found"));
    }

    private int getNextVersionNumber(Long questionId) {
        List<QuestionVersion> versions = questionVersionRepository.findByQuestionIdOrderByIdDesc(questionId);
        return versions.isEmpty() ? 1 : versions.get(0).getVersionNumber() + 1;
    }

    private String serializeQuestion(Question question) {
        return question.getQuestionText();
    }
}