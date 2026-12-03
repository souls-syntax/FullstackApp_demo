package com.testnexus.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class UserDto {

    public static class ProfileResponse {
        private Long id; private String name; private String email;
        private String role; private String branch; private String year; private String roll;
        private String dept; private String subject; private String institute; private String phone;
        private String status; private boolean canEditProfile; private boolean mustChangePassword;
        public ProfileResponse() {}
        public ProfileResponse(Long id, String name, String email, String role, String branch, String year, String roll,
                                String dept, String subject, String institute, String phone,
                                String status, boolean canEditProfile, boolean mustChangePassword) {
            this.id = id; this.name = name; this.email = email; this.role = role;
            this.branch = branch; this.year = year; this.roll = roll;
            this.dept = dept; this.subject = subject; this.institute = institute; this.phone = phone;
            this.status = status; this.canEditProfile = canEditProfile; this.mustChangePassword = mustChangePassword;
        }
        public Long getId() { return id; } public String getName() { return name; }
        public String getEmail() { return email; } public String getRole() { return role; }
        public String getBranch() { return branch; } public String getYear() { return year; }
        public String getRoll() { return roll; } public String getDept() { return dept; }
        public String getSubject() { return subject; } public String getInstitute() { return institute; }
        public String getPhone() { return phone; } public String getStatus() { return status; }
        public boolean isCanEditProfile() { return canEditProfile; }
        public boolean isMustChangePassword() { return mustChangePassword; }
    }

    public static class UpdateProfileRequest {
        private String name; private String branch; private String year; private String phone;
        private String roll; private String dept; private String subject; private String institute;
        public UpdateProfileRequest() {}
        public String getName() { return name; } public void setName(String n) { this.name = n; }
        public String getBranch() { return branch; } public void setBranch(String b) { this.branch = b; }
        public String getYear() { return year; } public void setYear(String y) { this.year = y; }
        public String getPhone() { return phone; } public void setPhone(String p) { this.phone = p; }
        public String getRoll() { return roll; } public void setRoll(String r) { this.roll = r; }
        public String getDept() { return dept; } public void setDept(String d) { this.dept = d; }
        public String getSubject() { return subject; } public void setSubject(String s) { this.subject = s; }
        public String getInstitute() { return institute; } public void setInstitute(String i) { this.institute = i; }
    }

    public static class ChangePasswordRequest {
        @NotBlank private String currentPassword;
        @NotBlank @Size(min = 6) private String newPassword;
        public ChangePasswordRequest() {}
        public String getCurrentPassword() { return currentPassword; }
        public void setCurrentPassword(String p) { this.currentPassword = p; }
        public String getNewPassword() { return newPassword; }
        public void setNewPassword(String p) { this.newPassword = p; }
    }

    /** Head-Admin-only: create a single Faculty or Student account. */
    public static class CreateUserRequest {
        @NotBlank private String name;
        @NotBlank private String email;
        private String password; // blank -> platform default (TestNexus@123)
        @NotBlank private String role; // "faculty" | "student"
        private String roll; private String branch;
        private String dept; private String subject;
        public CreateUserRequest() {}
        public String getName() { return name; } public void setName(String n) { this.name = n; }
        public String getEmail() { return email; } public void setEmail(String e) { this.email = e; }
        public String getPassword() { return password; } public void setPassword(String p) { this.password = p; }
        public String getRole() { return role; } public void setRole(String r) { this.role = r; }
        public String getRoll() { return roll; } public void setRoll(String r) { this.roll = r; }
        public String getBranch() { return branch; } public void setBranch(String b) { this.branch = b; }
        public String getDept() { return dept; } public void setDept(String d) { this.dept = d; }
        public String getSubject() { return subject; } public void setSubject(String s) { this.subject = s; }
    }

    /** Head-Admin-only: bulk create, matching the rows already parsed client-side from the uploaded .xlsx. */
    public static class BulkCreateRequest {
        private java.util.List<CreateUserRequest> users;
        public BulkCreateRequest() {}
        public java.util.List<CreateUserRequest> getUsers() { return users; }
        public void setUsers(java.util.List<CreateUserRequest> u) { this.users = u; }
    }

    public static class BulkCreateResult {
        private int added; private int skipped; private java.util.List<String> errors;
        public BulkCreateResult() {}
        public BulkCreateResult(int added, int skipped, java.util.List<String> errors) {
            this.added = added; this.skipped = skipped; this.errors = errors;
        }
        public int getAdded() { return added; } public int getSkipped() { return skipped; }
        public java.util.List<String> getErrors() { return errors; }
    }

    public static class EditPermissionRequest {
        private boolean canEditProfile;
        public EditPermissionRequest() {}
        public boolean isCanEditProfile() { return canEditProfile; } public void setCanEditProfile(boolean b) { this.canEditProfile = b; }
    }

    /** Head Admin editing an existing faculty/student's details. */
    public static class AdminUpdateUserRequest {
        private String name; private String email;
        private String roll; private String branch; private String dept; private String subject;
        public AdminUpdateUserRequest() {}
        public String getName() { return name; } public void setName(String n) { this.name = n; }
        public String getEmail() { return email; } public void setEmail(String e) { this.email = e; }
        public String getRoll() { return roll; } public void setRoll(String r) { this.roll = r; }
        public String getBranch() { return branch; } public void setBranch(String b) { this.branch = b; }
        public String getDept() { return dept; } public void setDept(String d) { this.dept = d; }
        public String getSubject() { return subject; } public void setSubject(String s) { this.subject = s; }
    }

    public static class StatusRequest {
        private String status; // "ACTIVE" | "INACTIVE"
        public StatusRequest() {}
        public String getStatus() { return status; } public void setStatus(String s) { this.status = s; }
    }
}
