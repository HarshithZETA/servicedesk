package com.nexdesk.repository;

import com.nexdesk.domain.entity.User;
import com.nexdesk.domain.enums.RoleName;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    List<User> findByRoleNameAndActiveTrue(RoleName roleName);
    List<User> findByRoleName(RoleName roleName);

    @Query("""
        SELECT u FROM User u
        WHERE (:search IS NULL OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(COALESCE(u.department, '')) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:role IS NULL OR u.role.name = :role)
          AND (:active IS NULL OR u.active = :active)
        """)
    Page<User> searchUsers(@Param("search") String search,
                           @Param("role") RoleName role,
                           @Param("active") Boolean active,
                           Pageable pageable);
}
