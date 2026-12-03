package com.testnexus.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDto {

    public static class LoginRequest {
        @NotBlank @Email private String email;
        @NotBlank private String password;
        public LoginRequest() {}
        public String getEmail() { return email; } public void setEmail(String e) { this.email = e; }
        public String getPassword() { return password; } public void setPassword(String p) { this.password = p; }
    }

    public static class RegisterRequest {
        @NotBlank private String name;
        @NotBlank @Email private String email;
        @NotBlank @Size(min = 6) private String password;
        private String branch; private String year;
        public RegisterRequest() {}
        public String getName() { return name; } public void setName(String n) { this.name = n; }
        public String getEmail() { return email; } public void setEmail(String e) { this.email = e; }
        public String getPassword() { return password; } public void setPassword(String p) { this.password = p; }
        public String getBranch() { return branch; } public void setBranch(String b) { this.branch = b; }
        public String getYear() { return year; } public void setYear(String y) { this.year = y; }
    }

    public static class RefreshRequest {
        @NotBlank private String refreshToken;
        public RefreshRequest() {}
        public String getRefreshToken() { return refreshToken; } public void setRefreshToken(String t) { this.refreshToken = t; }
    }

    public static class AuthResponse {
        private String token; private String refreshToken; private Long userId; private String name;
        private String email; private String role; private String branch; private String year;
        private String roll; private String dept; private String subject;
        private String institute; private String phone;
        private boolean mustChangePassword; private boolean canEditProfile;
        public AuthResponse() {}
        public AuthResponse(String token, String refreshToken, Long userId, String name, String email, String role, String branch, String year,
                             String roll, String dept, String subject, String institute, String phone,
                             boolean mustChangePassword, boolean canEditProfile) {
            this.token = token; this.refreshToken = refreshToken; this.userId = userId; this.name = name;
            this.email = email; this.role = role; this.branch = branch; this.year = year;
            this.roll = roll; this.dept = dept; this.subject = subject;
            this.institute = institute; this.phone = phone;
            this.mustChangePassword = mustChangePassword; this.canEditProfile = canEditProfile;
        }
        public String getToken() { return token; } public String getRefreshToken() { return refreshToken; } public Long getUserId() { return userId; }
        public String getName() { return name; } public String getEmail() { return email; }
        public String getRole() { return role; } public String getBranch() { return branch; }
        public String getYear() { return year; }
        public String getRoll() { return roll; } public String getDept() { return dept; }
        public String getSubject() { return subject; } public String getInstitute() { return institute; }
        public String getPhone() { return phone; }
        public boolean isMustChangePassword() { return mustChangePassword; }
        public boolean isCanEditProfile() { return canEditProfile; }
    }

    /** Response for /refresh-token — new access token only, same refresh token stays valid. */
    public static class RefreshResponse {
        private String token;
        public RefreshResponse() {}
        public RefreshResponse(String token) { this.token = token; }
        public String getToken() { return token; } public void setToken(String t) { this.token = t; }
    }
}
