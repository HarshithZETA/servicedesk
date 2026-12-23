package com.nexdesk;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class NexDeskApplication {
    public static void main(String[] args) {
        SpringApplication.run(NexDeskApplication.class, args);
    }
}
