package com.testnexus.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "question_constraints")
public class QuestionConstraint {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id", nullable = false)
    private Question question;

    @Column(name = "constraint_text", nullable = false, columnDefinition = "TEXT")
    private String constraintText;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public QuestionConstraint() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Question getQuestion() { return question; }
    public void setQuestion(Question question) { this.question = question; }
    public String getConstraintText() { return constraintText; }
    public void setConstraintText(String constraintText) { this.constraintText = constraintText; }
    public int getSortOrder() { return sortOrder; }
    public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}