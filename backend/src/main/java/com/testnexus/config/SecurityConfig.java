package com.testnexus.config;

import com.testnexus.security.JwtAuthFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;
    private final UserDetailsService userDetailsService;

    @Value("#{'${spring.web.cors.allowed-origins}'.split(',')}")
    private List<String> allowedOrigins;

    public SecurityConfig(JwtAuthFilter jwtAuthFilter, UserDetailsService userDetailsService) {
        this.jwtAuthFilter = jwtAuthFilter;
        this.userDetailsService = userDetailsService;
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(ex -> ex.authenticationEntryPoint((request, response, authException) -> {
                response.setStatus(jakarta.servlet.http.HttpServletResponse.SC_UNAUTHORIZED);
                response.setContentType("application/json");
                response.getWriter().write("{\"error\":\"Your session has expired. Please sign in again.\"}");
            }))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/logout", "/api/auth/logout-all").authenticated()
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/ws/**").permitAll()
                // Faculty + Head Admin both author content
                .requestMatchers("/api/questions/**").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/exams/create").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/exams/*/submit-for-approval").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/exams/*/close").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/exams/*/open").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/exams/*/delete").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/exams/*/toggle-result").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/exams/*/mcq-questions").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                // Exam approval: any faculty may approve peer exams, plus Head Admin
                .requestMatchers("/api/exams/drafts").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/exams/*/self-approve").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/exams/*/approve").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/exams/*/reject").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/exams/pending-approval").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/students/**").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/analytics/**").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/results/exam/**").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                // Head Admin only: user management, bulk upload, certificate issuance
                .requestMatchers("/api/users/create", "/api/users/bulk-upload", "/api/users/*/edit-permission", "/api/users/*/status").hasAuthority("ROLE_SUPERADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/users/profile").authenticated() // must come before the wildcard PUT rule below
                .requestMatchers(HttpMethod.PUT, "/api/users/*").hasAuthority("ROLE_SUPERADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/users/*").hasAuthority("ROLE_SUPERADMIN")
                .requestMatchers("/api/certificates/verify/**").permitAll()
                .requestMatchers("/api/certificates/issue/**").hasAnyAuthority("ROLE_FACULTY", "ROLE_SUPERADMIN")
                .requestMatchers("/api/certificates/**").authenticated()
                .requestMatchers("/api/exams/*/submit").hasAuthority("ROLE_STUDENT")
                .requestMatchers("/api/exams/*/start").hasAuthority("ROLE_STUDENT")
                .requestMatchers("/api/results/my").hasAuthority("ROLE_STUDENT")
                .requestMatchers("/api/proctoring/**").hasAuthority("ROLE_STUDENT")
                .requestMatchers("/api/judge/**").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/exams").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/exams/*").authenticated()
                .requestMatchers("/api/users/**").authenticated()
                .requestMatchers("/api/results/**").authenticated()
                .anyRequest().authenticated()
            )
            .authenticationProvider(authenticationProvider())
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(allowedOrigins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    // @Bean
    // public AuthenticationProvider authenticationProvider() {
    //     DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
    //     provider.setUserDetailsService(userDetailsService);
    //     provider.setPasswordEncoder(passwordEncoder());
    //     return provider;
    // }
    @Bean
    public AuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }
}
