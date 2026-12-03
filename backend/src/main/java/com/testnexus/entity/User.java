package com.testnexus.entity;

import jakarta.persistence.*;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

/**
 * Unified user entity for all three TestNexus roles.
 *
 *  - ROLE_SUPERADMIN: Head Admin. Exactly one seeded account. Creates faculty
 *    and student accounts (singly or via bulk Excel upload), approves exams,
 *    issues certificates, has full platform control.
 *  - ROLE_FACULTY:    Creates question banks & exams. Exams need approval
 *    (by Head Admin OR by peer faculty) before students can attempt them.
 *  - ROLE_STUDENT:    Takes exams.
 *
 * There is no public self sign-up. Faculty/Student accounts are always
 * created by a Head Admin, with generated credentials emailed to them
 * (mustChangePassword = true on first login).
 */
@Entity
@Table(name = "users")
public class User implements UserDetails {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AccountStatus status = AccountStatus.ACTIVE;

    // Forces a password-change flow right after first login (bulk-created / emailed accounts).
    @Column(name = "must_change_password", nullable = false)
    private boolean mustChangePassword = false;

    // Head Admin can toggle whether faculty/students may self-edit their profile.
    @Column(name = "can_edit_profile", nullable = false)
    private boolean canEditProfile = false;

    private String phone;

    // --- Student-specific ---
    private String roll;
    private String branch;
    private String year;

    // --- Faculty-specific ---
    private String dept;
    private String subject;

    // --- Head Admin / institute-wide ---
    private String institute;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public User() {}

    @PrePersist
    protected void onCreate() { createdAt = LocalDateTime.now(); updatedAt = createdAt; }

    @PreUpdate
    protected void onUpdate() { updatedAt = LocalDateTime.now(); }

    public static Builder builder() { return new Builder(); }
    public static class Builder {
        private final User u = new User();
        public Builder id(Long id) { u.id = id; return this; }
        public Builder name(String name) { u.name = name; return this; }
        public Builder email(String email) { u.email = email; return this; }
        public Builder password(String password) { u.password = password; return this; }
        public Builder role(Role role) { u.role = role; return this; }
        public Builder status(AccountStatus status) { u.status = status; return this; }
        public Builder mustChangePassword(boolean b) { u.mustChangePassword = b; return this; }
        public Builder canEditProfile(boolean b) { u.canEditProfile = b; return this; }
        public Builder phone(String phone) { u.phone = phone; return this; }
        public Builder roll(String roll) { u.roll = roll; return this; }
        public Builder branch(String branch) { u.branch = branch; return this; }
        public Builder year(String year) { u.year = year; return this; }
        public Builder dept(String dept) { u.dept = dept; return this; }
        public Builder subject(String subject) { u.subject = subject; return this; }
        public Builder institute(String institute) { u.institute = institute; return this; }
        public User build() { return u; }
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public void setPassword(String password) { this.password = password; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public AccountStatus getStatus() { return status; }
    public void setStatus(AccountStatus status) { this.status = status; }
    public boolean isMustChangePassword() { return mustChangePassword; }
    public void setMustChangePassword(boolean mustChangePassword) { this.mustChangePassword = mustChangePassword; }
    public boolean isCanEditProfile() { return canEditProfile; }
    public void setCanEditProfile(boolean canEditProfile) { this.canEditProfile = canEditProfile; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getRoll() { return roll; }
    public void setRoll(String roll) { this.roll = roll; }
    public String getBranch() { return branch; }
    public void setBranch(String branch) { this.branch = branch; }
    public String getYear() { return year; }
    public void setYear(String year) { this.year = year; }
    public String getDept() { return dept; }
    public void setDept(String dept) { this.dept = dept; }
    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }
    public String getInstitute() { return institute; }
    public void setInstitute(String institute) { this.institute = institute; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }

    // UserDetails
    @Override public Collection<? extends GrantedAuthority> getAuthorities() { return List.of(new SimpleGrantedAuthority(role.name())); }
    @Override public String getPassword() { return password; }
    @Override public String getUsername() { return email; }
    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return status != AccountStatus.INACTIVE; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return status == AccountStatus.ACTIVE; }

    public enum Role { ROLE_SUPERADMIN, ROLE_FACULTY, ROLE_STUDENT }
    public enum AccountStatus { ACTIVE, INACTIVE }
}
