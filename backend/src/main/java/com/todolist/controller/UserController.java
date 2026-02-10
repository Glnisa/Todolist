package com.todolist.controller;

import com.todolist.model.User;
import com.todolist.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/users")
@CrossOrigin(origins = "*")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;

    @Autowired
    private com.todolist.security.JwtUtils jwtUtils;

    @PostMapping("/login")
    public ResponseEntity<?> login(
            @org.springframework.web.bind.annotation.RequestBody @jakarta.validation.Valid User loginRequest) {
        try {
            Optional<User> existingUser = userRepository.findByUsername(loginRequest.getUsername());

            if (existingUser.isPresent()) {
                // Verify password
                if (passwordEncoder.matches(loginRequest.getPassword(), existingUser.get().getPassword())) {
                    String token = jwtUtils.generateToken(existingUser.get().getUsername(), existingUser.get().getId());
                    java.util.Map<String, Object> response = new java.util.HashMap<>();
                    response.put("user", existingUser.get());
                    response.put("token", token);
                    return new ResponseEntity<>(response, HttpStatus.OK);
                } else {
                    return new ResponseEntity<>("Hatalı şifre!", HttpStatus.UNAUTHORIZED);
                }
            } else {
                // Register new user
                if (loginRequest.getUsername() == null || loginRequest.getUsername().isEmpty() ||
                        loginRequest.getPassword() == null || loginRequest.getPassword().isEmpty()) {
                    return new ResponseEntity<>("Kullanıcı adı ve şifre zorunludur!", HttpStatus.BAD_REQUEST);
                }

                User newUser = new User(
                        loginRequest.getUsername(),
                        loginRequest.getEmail(),
                        passwordEncoder.encode(loginRequest.getPassword()));
                User savedUser = userRepository.save(newUser);
                String token = jwtUtils.generateToken(savedUser.getUsername(), savedUser.getId());

                java.util.Map<String, Object> response = new java.util.HashMap<>();
                response.put("user", savedUser);
                response.put("token", token);
                return new ResponseEntity<>(response, HttpStatus.CREATED);
            }
        } catch (Exception e) {
            return new ResponseEntity<>(e.getMessage(), HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}
