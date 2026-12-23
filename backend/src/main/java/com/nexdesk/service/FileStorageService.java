package com.nexdesk.service;

import com.nexdesk.common.exception.BusinessRuleException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/png", "image/jpeg", "image/webp", "image/gif",
            "application/pdf", "text/plain", "text/csv", "application/json",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            ".png", ".jpg", ".jpeg", ".webp", ".gif", ".pdf", ".txt", ".csv", ".log", ".json", ".docx", ".xlsx"
    );

    private final Path uploadRoot;
    private final long maxSizeBytes;

    public FileStorageService(@Value("${app.upload.dir}") String uploadDir,
                              @Value("${app.upload.max-size-bytes}") long maxSizeBytes) {
        this.uploadRoot = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.maxSizeBytes = maxSizeBytes;
        try {
            Files.createDirectories(this.uploadRoot);
        } catch (IOException ex) {
            throw new IllegalStateException("Could not initialize upload directory", ex);
        }
    }

    public StoredFile store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Uploaded file cannot be empty");
        }
        if (file.getSize() > maxSizeBytes) {
            throw new BusinessRuleException("File exceeds maximum permitted size of " + (maxSizeBytes / (1024 * 1024)) + "MB");
        }

        String originalName = Paths.get(file.getOriginalFilename() != null ? file.getOriginalFilename() : "file")
                .getFileName().toString().replaceAll("[^a-zA-Z0-9._-]", "_");

        String ext = "";
        int dot = originalName.lastIndexOf('.');
        if (dot >= 0) ext = originalName.substring(dot).toLowerCase();

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "application/octet-stream";
        if (!ALLOWED_EXTENSIONS.contains(ext) || (!ALLOWED_CONTENT_TYPES.contains(contentType) && !ext.equals(".log"))) {
            throw new BusinessRuleException("Unsupported file type. Allowed formats: PNG, JPG, PDF, TXT, LOG, CSV, JSON, DOCX, XLSX");
        }

        String storedName = UUID.randomUUID() + ext;
        Path target = uploadRoot.resolve(storedName).normalize();
        if (!target.startsWith(uploadRoot)) {
            throw new BusinessRuleException("Invalid file path");
        }

        try {
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return new StoredFile(originalName, storedName, contentType, file.getSize());
        } catch (IOException ex) {
            throw new BusinessRuleException("Failed to save attachment: " + ex.getMessage());
        }
    }

    public Resource loadAsResource(String storedFilename) {
        try {
            Path path = uploadRoot.resolve(storedFilename).normalize();
            if (!path.startsWith(uploadRoot) || !Files.exists(path)) {
                throw new BusinessRuleException("Attachment file not found on storage");
            }
            return new UrlResource(path.toUri());
        } catch (MalformedURLException ex) {
            throw new BusinessRuleException("Unable to read attachment");
        }
    }

    public record StoredFile(String originalFilename, String storedFilename, String contentType, long fileSize) {}
}
