package com.nexdesk.service;

import com.nexdesk.common.exception.BusinessRuleException;
import com.nexdesk.common.exception.ResourceNotFoundException;
import com.nexdesk.domain.entity.TicketCategory;
import com.nexdesk.domain.entity.User;
import com.nexdesk.dto.category.CategoryDto;
import com.nexdesk.repository.TicketCategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final TicketCategoryRepository categoryRepository;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public List<CategoryDto> listCategories(boolean includeInactive) {
        List<TicketCategory> list = includeInactive
                ? categoryRepository.findAll()
                : categoryRepository.findByActiveTrueOrderByNameAsc();
        return list.stream().map(CategoryDto::from).toList();
    }

    @Transactional
    public CategoryDto create(CategoryDto dto, User actor, String ip) {
        if (categoryRepository.findByNameIgnoreCase(dto.name().trim()).isPresent()) {
            throw new BusinessRuleException("Category already exists: " + dto.name());
        }
        TicketCategory saved = categoryRepository.save(TicketCategory.builder()
                .name(dto.name().trim())
                .description(dto.description())
                .active(true)
                .build());
        auditService.record(actor, "CATEGORY_CREATED", "CATEGORY", saved.getId().toString(),
                "Created category " + saved.getName(), ip);
        return CategoryDto.from(saved);
    }

    @Transactional
    public CategoryDto update(Long id, CategoryDto dto, User actor, String ip) {
        TicketCategory cat = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
        cat.setName(dto.name().trim());
        cat.setDescription(dto.description());
        cat.setActive(dto.active());
        TicketCategory saved = categoryRepository.save(cat);
        auditService.record(actor, "CATEGORY_UPDATED", "CATEGORY", saved.getId().toString(),
                "Updated category " + saved.getName(), ip);
        return CategoryDto.from(saved);
    }
}
