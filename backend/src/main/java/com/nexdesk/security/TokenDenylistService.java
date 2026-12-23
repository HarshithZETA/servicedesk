package com.nexdesk.security;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
public class TokenDenylistService {

    private static final String PREFIX = "nexdesk:jwt:revoked:";
    private final StringRedisTemplate redisTemplate;
    private final Map<String, Instant> fallbackDenylist = new ConcurrentHashMap<>();

    public TokenDenylistService(@Autowired(required = false) StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public void revoke(String jti, Instant expiresAt) {
        if (jti == null || expiresAt == null) return;
        Duration ttl = Duration.between(Instant.now(), expiresAt);
        if (ttl.isNegative() || ttl.isZero()) return;

        if (redisTemplate != null) {
            try {
                redisTemplate.opsForValue().set(PREFIX + jti, "1", ttl);
                return;
            } catch (Exception ex) {
                log.warn("Redis unavailable for token denylist, falling back to in-memory store: {}", ex.getMessage());
            }
        }
        fallbackDenylist.put(jti, expiresAt);
    }

    public boolean isRevoked(String jti) {
        if (jti == null) return false;
        if (redisTemplate != null) {
            try {
                Boolean exists = redisTemplate.hasKey(PREFIX + jti);
                if (Boolean.TRUE.equals(exists)) return true;
            } catch (Exception ex) {
                log.debug("Redis check skipped, using fallback denylist");
            }
        }
        Instant exp = fallbackDenylist.get(jti);
        if (exp == null) return false;
        if (exp.isBefore(Instant.now())) {
            fallbackDenylist.remove(jti);
            return false;
        }
        return true;
    }
}
