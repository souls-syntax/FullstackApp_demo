package com.testnexus.repository;

import com.testnexus.entity.User;
import com.testnexus.entity.User.Role;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    List<User> findByRole(Role role);
    List<User> findByRoleAndNameContainingIgnoreCase(Role role, String name);
    long countByRole(Role role);
}
