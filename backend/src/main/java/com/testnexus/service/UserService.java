package com.testnexus.service;

import com.testnexus.dto.UserDto;
import com.testnexus.entity.User;
import com.testnexus.entity.User.AccountStatus;
import com.testnexus.entity.User.Role;
import com.testnexus.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.ArrayList;
import java.util.List;

@Service
public class UserService {
    private static final String DEFAULT_PASSWORD = "TestNexus@123";
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final AuditLogService auditLogService;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, EmailService emailService, AuditLogService auditLogService) {
        this.userRepository = userRepository; this.passwordEncoder = passwordEncoder; this.emailService = emailService;
        this.auditLogService = auditLogService;
    }

    public UserDto.ProfileResponse getProfile(Long userId) { return toProfile(findOrThrow(userId)); }

    public UserDto.ProfileResponse updateProfile(Long userId, UserDto.UpdateProfileRequest req) {
        User user = findOrThrow(userId);
        // Head Admin controls whether faculty/students may self-edit (canEditProfile).
        // Head Admin itself is always allowed to edit its own profile.
        if (user.getRole() != Role.ROLE_SUPERADMIN && !user.isCanEditProfile())
            throw new org.springframework.security.access.AccessDeniedException("Profile editing is disabled for your account. Contact the Head Admin.");
        if (req.getName() != null && !req.getName().isBlank()) user.setName(req.getName());
        if (req.getPhone() != null) user.setPhone(req.getPhone());
        if (user.getRole() == Role.ROLE_STUDENT) {
            if (req.getBranch() != null) user.setBranch(req.getBranch());
            if (req.getYear() != null) user.setYear(req.getYear());
            if (req.getRoll() != null) user.setRoll(req.getRoll());
        } else if (user.getRole() == Role.ROLE_FACULTY) {
            if (req.getDept() != null) user.setDept(req.getDept());
            if (req.getSubject() != null) user.setSubject(req.getSubject());
        } else if (user.getRole() == Role.ROLE_SUPERADMIN) {
            if (req.getInstitute() != null) user.setInstitute(req.getInstitute());
        }
        return toProfile(userRepository.save(user));
    }

    public void changePassword(Long userId, UserDto.ChangePasswordRequest req) {
        User user = findOrThrow(userId);
        if (!passwordEncoder.matches(req.getCurrentPassword(), user.getPassword()))
            throw new BadCredentialsException("Current password is incorrect");
        user.setPassword(passwordEncoder.encode(req.getNewPassword()));
        user.setMustChangePassword(false);
        userRepository.save(user);
    }

    // ---------- Head Admin: account creation ----------

    @Transactional
    public UserDto.ProfileResponse createUser(UserDto.CreateUserRequest req, User actor) {
        String email = req.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) throw new IllegalArgumentException("A user with this email already exists: " + email);
        Role role = parseStaffRole(req.getRole());
        String password = (req.getPassword() == null || req.getPassword().isBlank()) ? DEFAULT_PASSWORD : req.getPassword();

        User.Builder b = User.builder().name(nonBlank(req.getName(), email.split("@")[0])).email(email)
                .password(passwordEncoder.encode(password)).role(role).canEditProfile(false);
        if (role == Role.ROLE_STUDENT) { b.roll(req.getRoll()); b.branch(req.getBranch()); }
        else { b.dept(req.getDept()); b.subject(req.getSubject()); }
        User user = b.build();
        user.setMustChangePassword(true);
        User saved = userRepository.save(user);

        emailService.sendCredentialsEmail(saved.getName(), saved.getEmail(), password, role == Role.ROLE_FACULTY ? "Faculty" : "Student");
        auditLogService.log(actor, "CREATE", "User", saved.getId(), null, saved.getEmail() + " (" + role + ")");
        return toProfile(saved);
    }

    // Bulk-creates accounts from a parsed Excel upload; existing emails are skipped.
    @Transactional
    public UserDto.BulkCreateResult bulkCreate(UserDto.BulkCreateRequest req, User actor) {
        int added = 0, skipped = 0;
        List<String> errors = new ArrayList<>();
        if (req.getUsers() == null) return new UserDto.BulkCreateResult(0, 0, errors);

        for (UserDto.CreateUserRequest row : req.getUsers()) {
            try {
                if (row.getEmail() == null || row.getEmail().isBlank()) { errors.add("Row skipped: missing email"); continue; }
                String email = row.getEmail().trim().toLowerCase();
                if (userRepository.existsByEmail(email)) { skipped++; continue; }
                createUser(row, actor);
                added++;
            } catch (Exception e) {
                errors.add((row.getEmail() != null ? row.getEmail() : "row") + ": " + e.getMessage());
            }
        }
        if (added > 0) auditLogService.log(actor, "BULK_CREATE", "User", null, null, added + " account(s) created, " + skipped + " skipped");
        return new UserDto.BulkCreateResult(added, skipped, errors);
    }

    public UserDto.ProfileResponse setEditPermission(Long userId, boolean canEdit) {
        User user = findOrThrow(userId);
        user.setCanEditProfile(canEdit);
        return toProfile(userRepository.save(user));
    }

    public UserDto.ProfileResponse setStatus(Long userId, String statusStr, User actor) {
        User user = findOrThrow(userId);
        String oldStatus = user.getStatus().name();
        user.setStatus(AccountStatus.valueOf(statusStr.toUpperCase()));
        auditLogService.log(actor, "STATUS_CHANGE", "User", userId, oldStatus, user.getStatus().name());
        return toProfile(userRepository.save(user));
    }

    private Role parseStaffRole(String roleStr) {
        return switch (roleStr.toLowerCase()) {
            case "faculty" -> Role.ROLE_FACULTY;
            case "student" -> Role.ROLE_STUDENT;
            default -> throw new IllegalArgumentException("Head Admin can only create faculty or student accounts, got: " + roleStr);
        };
    }

    private String nonBlank(String s, String fallback) { return (s == null || s.isBlank()) ? fallback : s; }

    public List<UserDto.ProfileResponse> getAllStudents() {
        return userRepository.findByRole(Role.ROLE_STUDENT).stream().map(this::toProfile).toList();
    }

    public List<UserDto.ProfileResponse> getAllFaculty() {
        return userRepository.findByRole(Role.ROLE_FACULTY).stream().map(this::toProfile).toList();
    }

    /** Head Admin editing an existing faculty/student's details. */
    @Transactional
    public UserDto.ProfileResponse adminUpdateUser(Long id, UserDto.AdminUpdateUserRequest req, User actor) {
        User user = findOrThrow(id);
        if (req.getEmail() != null && !req.getEmail().isBlank()) {
            String email = req.getEmail().trim().toLowerCase();
            if (!email.equals(user.getEmail()) && userRepository.existsByEmail(email))
                throw new IllegalArgumentException("That email is already used by another account: " + email);
            user.setEmail(email);
        }
        if (req.getName() != null && !req.getName().isBlank()) user.setName(req.getName().trim());
        if (user.getRole() == Role.ROLE_STUDENT) {
            if (req.getRoll() != null) user.setRoll(req.getRoll().trim());
            if (req.getBranch() != null) user.setBranch(req.getBranch().trim());
        } else if (user.getRole() == Role.ROLE_FACULTY) {
            if (req.getDept() != null) user.setDept(req.getDept().trim());
            if (req.getSubject() != null) user.setSubject(req.getSubject().trim());
        }
        User saved = userRepository.save(user);
        auditLogService.log(actor, "UPDATE", "User", saved.getId(), null, saved.getEmail());
        return toProfile(saved);
    }

    // Hard-deletes an account; blocked with a clear message if FK constraints reject it
    // (existing results/exams/questions) — points the admin at deactivation instead.
    @Transactional
    public void deleteUser(Long id, User actor) {
        User user = findOrThrow(id);
        try {
            userRepository.delete(user);
            userRepository.flush(); // force the constraint check now, inside this try block
            auditLogService.log(actor, "DELETE", "User", id, user.getEmail(), null);
        } catch (org.springframework.dao.DataIntegrityViolationException e) {
            throw new IllegalStateException(
                    "Cannot delete " + user.getName() + " — they have existing exam results, exams, or questions on record. " +
                    "Deactivate the account instead (toggle its status) to preserve those records.");
        }
    }

    private User findOrThrow(Long id) {
        return userRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("User not found: " + id));
    }

    private String frontendRole(Role role) {
        return switch (role) {
            case ROLE_SUPERADMIN -> "superadmin";
            case ROLE_FACULTY -> "faculty";
            case ROLE_STUDENT -> "student";
        };
    }

    private UserDto.ProfileResponse toProfile(User u) {
        return new UserDto.ProfileResponse(
                u.getId(), u.getName(), u.getEmail(), frontendRole(u.getRole()), u.getBranch(), u.getYear(), u.getRoll(),
                u.getDept(), u.getSubject(), u.getInstitute(), u.getPhone(),
                u.getStatus().name(), u.isCanEditProfile(), u.isMustChangePassword());
    }
}
