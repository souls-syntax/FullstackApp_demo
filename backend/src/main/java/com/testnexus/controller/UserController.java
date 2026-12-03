package com.testnexus.controller;

import com.testnexus.dto.UserDto;
import com.testnexus.entity.User;
import com.testnexus.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService userService;
    public UserController(UserService userService) { this.userService = userService; }

    @GetMapping("/profile")
    public ResponseEntity<UserDto.ProfileResponse> getProfile(@AuthenticationPrincipal User user) {
        return ResponseEntity.ok(userService.getProfile(user.getId()));
    }

    @PutMapping("/profile")
    public ResponseEntity<UserDto.ProfileResponse> updateProfile(@RequestBody UserDto.UpdateProfileRequest req, @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(userService.updateProfile(user.getId(), req));
    }

    @PostMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(@Valid @RequestBody UserDto.ChangePasswordRequest req, @AuthenticationPrincipal User user) {
        userService.changePassword(user.getId(), req);
        return ResponseEntity.ok(Map.of("message", "Password changed successfully"));
    }

    @GetMapping("/students")
    @PreAuthorize("hasAnyAuthority('ROLE_FACULTY','ROLE_SUPERADMIN')")
    public ResponseEntity<List<UserDto.ProfileResponse>> getAllStudents() {
        return ResponseEntity.ok(userService.getAllStudents());
    }

    @GetMapping("/faculty")
    @PreAuthorize("hasAuthority('ROLE_SUPERADMIN')")
    public ResponseEntity<List<UserDto.ProfileResponse>> getAllFaculty() {
        return ResponseEntity.ok(userService.getAllFaculty());
    }

    @PostMapping("/create")
    @PreAuthorize("hasAuthority('ROLE_SUPERADMIN')")
    public ResponseEntity<?> createUser(@Valid @RequestBody UserDto.CreateUserRequest req, @AuthenticationPrincipal User actor) {
        try { return ResponseEntity.status(201).body(userService.createUser(req, actor)); }
        catch (IllegalArgumentException e) { return ResponseEntity.status(409).body(Map.of("error", e.getMessage())); }
    }

    @PostMapping("/bulk-upload")
    @PreAuthorize("hasAuthority('ROLE_SUPERADMIN')")
    public ResponseEntity<UserDto.BulkCreateResult> bulkUpload(@RequestBody UserDto.BulkCreateRequest req, @AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(userService.bulkCreate(req, actor));
    }

    @PatchMapping("/{id}/edit-permission")
    @PreAuthorize("hasAuthority('ROLE_SUPERADMIN')")
    public ResponseEntity<UserDto.ProfileResponse> setEditPermission(@PathVariable Long id, @RequestBody UserDto.EditPermissionRequest req) {
        return ResponseEntity.ok(userService.setEditPermission(id, req.isCanEditProfile()));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAuthority('ROLE_SUPERADMIN')")
    public ResponseEntity<UserDto.ProfileResponse> setStatus(@PathVariable Long id, @RequestBody UserDto.StatusRequest req, @AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(userService.setStatus(id, req.getStatus(), actor));
    }

    /** Head Admin editing a faculty/student's details (not their own profile — see PUT /profile above for that). */
    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_SUPERADMIN')")
    public ResponseEntity<?> updateUser(@PathVariable Long id, @RequestBody UserDto.AdminUpdateUserRequest req, @AuthenticationPrincipal User actor) {
        try { return ResponseEntity.ok(userService.adminUpdateUser(id, req, actor)); }
        catch (IllegalArgumentException e) { return ResponseEntity.status(409).body(Map.of("error", e.getMessage())); }
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('ROLE_SUPERADMIN')")
    public ResponseEntity<?> deleteUser(@PathVariable Long id, @AuthenticationPrincipal User actor) {
        try { userService.deleteUser(id, actor); return ResponseEntity.noContent().build(); }
        catch (IllegalStateException e) { return ResponseEntity.status(409).body(Map.of("error", e.getMessage())); }
    }
}
