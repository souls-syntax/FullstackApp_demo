# TestNexus
# Project Structure & Development Guidelines

Version : 1.0

Project: TestNexus – Online Examination Platform

---

# Purpose

This document defines the official project structure, folder hierarchy, coding organization, and development rules that every team member must follow.

The purpose of this document is to ensure that every developer writes code in a consistent manner so that the project remains clean, maintainable, scalable, and easy to understand.

Every team member must follow this document before creating any new file or writing any new code.

---

# Project Repository Structure

```
Online-Examination-System
│
├── backend/
├── frontend/
├── docs/
│   ├── database/
│   ├── workflow/
│   └── postman/
│
├── .github/
├── README.md
└── .gitignore

```

---

# Folder Description

## backend

Contains the complete Spring Boot backend application.

Responsible for

- Business Logic
- REST APIs
- Authentication
- Authorization
- Database
- Validation
- Security

---

## frontend

Contains the complete React Application.

Responsible for

- User Interface
- Routing
- API Integration
- Forms
- Dashboard
- Exam Interface

---

## docs

Contains every technical document related to the project.

Examples

- Database
- APIs
- Git Workflow
- Development Guide
- Architecture

---

## .github

Contains GitHub specific configurations.

Examples

- Issue Templates
- Pull Request Templates
- GitHub Actions
- Workflows

---

# Backend Folder Structure

```
backend
└── src
    └── main
        ├── java
        │   └── com.examplatform
        │       ├── config
        │       ├── controller
        │       ├── dto
        │       │     ├── request
        │       │     └── response
        │       ├── entity
        │       ├── repository
        │       ├── security
        │       │     ├── config
        │       │     ├── filter
        │       │     ├── handler
        │       │     ├── jwt
        │       │     └── service
        │       ├── service
        │       │     ├── interfaces
        │       │     └── impl
        │       ├── exception
        │       ├── util
        │       └── validator
        │
        └── resources
              └── application.properties

```

---

# Backend Package Description

## config

Contains configuration classes.

Examples

- Swagger
- CORS
- Jackson
- ModelMapper
- OpenAPI

Never write business logic here.

---

## controller

Contains REST APIs.

Responsibilities

- Receive Request

- Validate Request

- Call Service

- Return Response

Controller should NEVER access the database directly.

---

## service

Contains business logic.

Responsibilities

- Validation

- Processing

- Calling Repository

- Returning DTO

Never write SQL here.

---

## repository

Contains database operations.

Responsibilities

- CRUD

- Queries

- Pagination

- Search

Only database-related code belongs here.

---

## entity

Contains JPA Entity classes.

Each entity represents one database table.

Example

```

User.java

Exam.java

Question.java

```

---

## dto

Contains

Request DTOs

Response DTOs

API Payload Objects

---

## security

Contains

JWT Generation
JWT Validation
Authentication Filter
Spring Security Configuration
Authentication Entry Point
Access Denied Handler

---

## exception

Contains

Global Exception Handler

Custom Buisness Exceptions

Standard Error Responses

---

## util

Contains reusable utility classes.

Examples

Date Utility

JWT Utility

Email Utility

Constants

---

## validator

Contains custom validation classes.

---

# Frontend Folder Structure

```
frontend
└── src
    ├── assets
    ├── components
    ├── context
    ├── hooks
    ├── layouts
    ├── pages
    ├── routes
    ├── services
    ├── types
    ├── utils
    ├── App.tsx
    └── main.tsx

```

---

# Frontend Folder Description

## assets

Images

Icons

Fonts

Logos

---

## components

Reusable UI Components.

Examples

Navbar

Sidebar

Button

Modal

Loader

---

## pages

Contains page-level components.

Examples

Login

Dashboard

Exam

Question Bank

Results

Profile

---

## services

Contains API calls.

Every API request must go here.

Never call Axios directly inside pages.

Example

```

login()

createExam()

deleteQuestion()

```

---

## context

Contains React Context Providers.

Examples

Authentication

Theme

User

---

## hooks

Contains custom React Hooks.

---

## types

Contains TypeScript interfaces.

---

## utils

Contains reusable helper functions.

---

# Rules for Creating Files

## Backend

Controller

```

UserController.java

ExamController.java

QuestionController.java

```

Service

```

UserService.java

ExamService.java

QuestionService.java

```

Repository

```

UserRepository.java

ExamRepository.java

```

Entity

```

User.java

Exam.java

Question.java

```

DTO

```

CreateUserRequest.java

UpdateExamRequest.java

LoginResponse.java

```

---

## Frontend

Pages

```

LoginPage.tsx

DashboardPage.tsx

ExamPage.tsx

```

Components

```

Navbar.tsx

Sidebar.tsx

QuestionCard.tsx

```

Services

```

authService.ts

examService.ts

questionService.ts

```

---

# Naming Conventions

Packages

Use lowercase.

Correct

```

controller

service

repository

```

Wrong

```

Controller

Service

Repository

```

---

Java Classes

Use PascalCase.

Correct

```

UserController

ExamService

QuestionRepository

```

---

Variables

Use camelCase.

Correct

```

studentName

examDuration

questionList

```

---

Constants

Use UPPER_CASE.

Correct

```

JWT_SECRET

MAX_ATTEMPTS

DEFAULT_PAGE_SIZE

```

---

Database Tables

Use snake_case.

Correct

```

exam_attempts

question_tags

user_sessions

```

Wrong

```

ExamAttempts

Exam_Attempts

```

---

API Endpoints

Always use plural nouns.

Correct

```

/api/users

/api/questions

/api/exams

```

Wrong

```

/api/getUsers

/api/addQuestion

```

---

# Development Rules

Every new feature must include

- Entity
- Repository
- Service
- Controller
- DTO
- Validation
- API Documentation

---

Never

- Write SQL inside Controller
- Access Repository directly from Controller
- Expose Entity to Frontend
- Hardcode values
- Push broken code

---

# Folder Ownership

Backend Team

Responsible for

backend/

Frontend Team

Responsible for

frontend/

Everyone

Responsible for

docs/

---

# Before Pushing Code

Every developer must ensure

✓ Project builds successfully

✓ No compilation errors

✓ Code formatted properly

✓ APIs tested

✓ No unnecessary files committed

✓ Documentation updated (if required)

---

# Code Review Checklist

Before creating a Pull Request, verify

- Code compiles
- No warnings
- Proper naming
- Clean code
- No duplicate logic
- APIs tested
- Database updated (if required)
- Documentation updated

---


End of Document