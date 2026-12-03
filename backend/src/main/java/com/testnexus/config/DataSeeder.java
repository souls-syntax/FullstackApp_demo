package com.testnexus.config;

import com.testnexus.entity.User;
import com.testnexus.entity.User.Role;
import com.testnexus.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Seeds the same three demo accounts TestNexus's frontend used to hardcode
 * in services/authService.js, so the two now line up out of the box.
 */
@Component
public class DataSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        boolean superAdminExists = userRepository.findAll().stream()
                .anyMatch(u -> u.getRole() == Role.ROLE_SUPERADMIN);
        if (superAdminExists) return;

        String defaultPw = passwordEncoder.encode("TestNexus@123");

        User headAdmin = User.builder()
                .name("TestNexus Head Admin").email("headadmin@testnexus.com")
                .password(defaultPw).role(Role.ROLE_SUPERADMIN)
                .institute("TestNexus Institute").phone("+91 9876500000")
                .canEditProfile(true).build();
        headAdmin.setMustChangePassword(false);

        User faculty = User.builder()
                .name("Faculty Demo").email("faculty@testnexus.com")
                .password(defaultPw).role(Role.ROLE_FACULTY)
                .dept("Computer Science").subject("Data Structures")
                .canEditProfile(false).build();
        faculty.setMustChangePassword(false);

        User student = User.builder()
                .name("Student Demo").email("student@testnexus.com")
                .password(defaultPw).role(Role.ROLE_STUDENT)
                .roll("CS2021001").branch("CSE")
                .canEditProfile(false).build();
        student.setMustChangePassword(false);

        userRepository.save(headAdmin);
        userRepository.save(faculty);
        userRepository.save(student);

        log.info("========================================");
        log.info("  Seeded demo accounts (password: TestNexus@123)");
        log.info("  Head Admin : headadmin@testnexus.com");
        log.info("  Faculty    : faculty@testnexus.com");
        log.info("  Student    : student@testnexus.com");
        log.info("========================================");
    }
}
