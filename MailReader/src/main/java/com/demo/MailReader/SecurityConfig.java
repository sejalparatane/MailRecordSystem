package com.demo.MailReader;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            // Disable security for development - allow all requests
            .authorizeHttpRequests(auth -> auth
                .anyRequest().permitAll()  // Allow everything without authentication
            )
            // Disable CSRF completely (required for POST requests from frontend)
            .csrf(csrf -> csrf.disable())
            // Allow H2 Console to work in frames
            .headers(headers -> headers
                .frameOptions(frameOptions -> frameOptions.disable())
            );
        
        return http.build();
    }
}