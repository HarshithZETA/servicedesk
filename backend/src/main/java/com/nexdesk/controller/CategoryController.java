package com.nexdesk.controller;

import com.nexdesk.domain.entity.User;
import com.nexdesk.dto.category.CategoryDto;
import com.nexdesk.security.UserPrincipal;
import com.nexdesk.service.CategoryService;
import com.nexdesk.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryService categoryService;
    private final UserService userService;

    @GetMapping
    public ResponseEntity<List<CategoryDto>> list(@RequestParam(defaultValue = "false") boolean includeInactive) {
        return ResponseEntity.ok(categoryService.listCategories(includeInactive));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<CategoryDto> create(@Valid @RequestBody CategoryDto dto,
                                              @AuthenticationPrincipal UserPrincipal principal,
                                              HttpServletRequest req) {
        User actor = userService.findEntity(principal.getId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(categoryService.create(dto, actor, req.getRemoteAddr()));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<CategoryDto> update(@PathVariable Long id,
                                              @Valid @RequestBody CategoryDto dto,
                                              @AuthenticationPrincipal UserPrincipal principal,
                                              HttpServletRequest req) {
        User actor = userService.findEntity(principal.getId());
        return ResponseEntity.ok(categoryService.update(id, dto, actor, req.getRemoteAddr()));
    }
}
