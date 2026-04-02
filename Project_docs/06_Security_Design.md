# 06 — Security Design

## Overview

Security is implemented using **Spring Security 6** with stateless **JWT (JSON Web Token)** authentication. There are no HTTP sessions — every request is independently authenticated via a token in the `Authorization` header.

---

## 1. Authentication Flow

```
┌────────────────────────────────────────────────────────────┐
│                    REGISTRATION                            │
│                                                            │
│  Client  ──POST /api/auth/register──►  AuthController      │
│                                              │             │
│                                        Validate request    │
│                                        Check duplicate     │
│                                          username/email    │
│                                        BCrypt.hash(pwd)    │
│                                        Save User to DB     │
│                                              │             │
│  Client  ◄── 200 { message: "..." } ─────────┘             │
└────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────┐
│                       LOGIN                                │
│                                                            │
│  Client  ──POST /api/auth/login──►  AuthController         │
│                                          │                 │
│                                  AuthenticationManager     │
│                                  .authenticate()           │
│                                          │                 │
│                                  UserDetailsServiceImpl    │
│                                  .loadUserByUsername()     │
│                                  BCrypt.matches(pwd, hash) │
│                                          │                 │
│                                  JwtUtils                  │
│                                  .generateJwtToken()       │
│                                  (HS256, 24h TTL)          │
│                                          │                 │
│  Client  ◄── 200 { token, username... } ─┘                 │
│           stores token in localStorage                     │
└────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────┐
│               AUTHENTICATED REQUEST                        │
│                                                            │
│  Client  ──GET /api/tasks──►  AuthTokenFilter              │
│           Authorization:           │                       │
│           Bearer <token>     parseJwt(request)             │
│                              JwtUtils.validate()           │
│                              getUsernameFromToken()        │
│                              loadUserByUsername()          │
│                              SecurityContextHolder.set()   │
│                                    │                       │
│                              Controller handles request    │
│  Client  ◄── 200 OK ───────────────┘                       │
└────────────────────────────────────────────────────────────┘
```

---

## 2. JWT Structure

**Algorithm:** HS256 (HMAC-SHA256)  
**Expiry:** 24 hours (`86400000` ms)  
**Secret:** Configured in `application.yml`:
```yaml
jwt:
  secret: aVeryLongSecretKeyForJwtAuthenticationThatMustBeAtLeast256BitsLong1234567890
  expirationMs: 86400000
```

**JWT Payload Claims:**
| Claim | Value |
|-------|-------|
| `sub` | username |
| `iat` | Issued-at timestamp |
| `exp` | Expiry timestamp (iat + 24h) |

**Token parsing via `jjwt` (JJWT library):**
```java
// Generate
Jwts.builder()
    .setSubject(username)
    .setIssuedAt(new Date())
    .setExpiration(new Date(now + expirationMs))
    .signWith(getSigningKey(), SignatureAlgorithm.HS256)
    .compact();

// Validate
Jwts.parserBuilder()
    .setSigningKey(getSigningKey())
    .build()
    .parseClaimsJws(token); // throws if invalid/expired
```

---

## 3. Security Filter Chain

**`AuthTokenFilter`** extends `OncePerRequestFilter`:

```
Every HTTP Request
       │
       ▼
AuthTokenFilter.doFilterInternal()
       │
       ├── parseJwt(request)
       │      ├── Check Authorization: Bearer <token>
       │      └── Fallback: ?token= query param (WebSocket handshake)
       │
       ├── IF token exists AND valid:
       │      ├── getUserNameFromJwtToken(token)
       │      ├── userDetailsService.loadUserByUsername(username)
       │      ├── Create UsernamePasswordAuthenticationToken
       │      └── SecurityContextHolder.setAuthentication(auth)
       │
       └── filterChain.doFilter() ──► Controller
```

---

## 4. Security Configuration

**Public endpoints (no JWT required):**
```
POST /api/auth/register
POST /api/auth/login
GET  /actuator/**
WS   /ws/**
```

**All other endpoints:** require valid JWT

```java
http
  .csrf(csrf -> csrf.disable())
  .sessionManagement(session -> session
      .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
  .authorizeHttpRequests(auth -> auth
      .requestMatchers("/api/auth/**").permitAll()
      .requestMatchers("/actuator/**").permitAll()
      .requestMatchers("/ws/**").permitAll()
      .anyRequest().authenticated())
  .addFilterBefore(authTokenFilter(), UsernamePasswordAuthenticationFilter.class);
```

---

## 5. Password Hashing

Passwords are hashed using **BCrypt** (`strength=10`):
```java
@Bean
public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
}
```

**Raw password is never stored.** Only the BCrypt hash is persisted in the `users.password` column.

---

## 6. UserDetailsImpl

Adapts the `User` entity to Spring Security's `UserDetails` interface:

```java
public class UserDetailsImpl implements UserDetails {
    private UUID id;
    private String username;
    private String email;
    @JsonIgnore private String password;
    private Collection<? extends GrantedAuthority> authorities;
    // ... getters + isAccountNonExpired() = true, etc.
}
```

---

## 7. Role System

All registered users currently receive `ROLE_ADMIN` automatically (single-tenant system). The `Role` enum and `authorities` infrastructure exist to allow role-based access control (RBAC) to be added in the future.

---

## 8. CORS Configuration

```java
@Bean
CorsConfigurationSource corsConfigurationSource() {
    CorsConfiguration config = new CorsConfiguration();
    config.setAllowedOriginPatterns(List.of("*"));
    config.setAllowedMethods(List.of("GET","POST","PUT","PATCH","DELETE","OPTIONS"));
    config.setAllowedHeaders(List.of("*"));
    config.setAllowCredentials(true);
    ...
}
```

> In production, replace `allowedOriginPatterns("*")` with the exact frontend domain.

---

## 9. WebSocket Authentication

The WebSocket `/ws` endpoint is permitted without JWT in the security config so the SockJS handshake can complete. The JWT is passed as a query parameter (`?token=<jwt>`) during the WebSocket upgrade request, which `AuthTokenFilter` reads via the `request.getParameter("token")` fallback.
