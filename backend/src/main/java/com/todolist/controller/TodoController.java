package com.todolist.controller;

import com.todolist.model.Todo;
import com.todolist.repository.TodoRepository;
import com.todolist.service.EmailService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/todos")
@CrossOrigin(origins = "*")
public class TodoController {

    @Autowired
    private com.todolist.security.JwtUtils jwtUtils;

    @Autowired
    private TodoRepository todoRepository;

    private String getUserIdFromToken(String authHeader) {
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            return jwtUtils.getUserIdFromToken(authHeader.substring(7));
        }
        return null;
    }

    // Get todos by userId
    @GetMapping
    public ResponseEntity<List<Todo>> getTodos(@RequestHeader("Authorization") String authHeader) {
        try {
            String userId = getUserIdFromToken(authHeader);
            if (userId == null)
                return new ResponseEntity<>(HttpStatus.UNAUTHORIZED);

            List<Todo> todos = todoRepository.findAllByOrderByCreatedAtDesc();
            todos = todos.stream()
                    .filter(t -> userId.equals(t.getUserId()))
                    .collect(Collectors.toList());

            return new ResponseEntity<>(todos, HttpStatus.OK);
        } catch (Exception e) {
            return new ResponseEntity<>(null, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // Get todo by id
    @GetMapping("/{id}")
    public ResponseEntity<Todo> getTodoById(@PathVariable("id") String id,
            @RequestHeader("Authorization") String authHeader) {
        String userId = getUserIdFromToken(authHeader);
        Optional<Todo> todoData = todoRepository.findById(id);

        if (todoData.isPresent() && todoData.get().getUserId().equals(userId)) {
            return new ResponseEntity<>(todoData.get(), HttpStatus.OK);
        }
        return new ResponseEntity<>(HttpStatus.NOT_FOUND);
    }

    // Create new todo
    @PostMapping
    public ResponseEntity<Todo> createTodo(@RequestBody @jakarta.validation.Valid Todo todo,
            @RequestHeader("Authorization") String authHeader) {
        try {
            String userId = getUserIdFromToken(authHeader);
            if (userId == null)
                return new ResponseEntity<>(HttpStatus.UNAUTHORIZED);

            todo.setUserId(userId); // Overwrite with secure ID
            todo.setCreatedAt(LocalDateTime.now());
            if (todo.getCompleted() == null)
                todo.setCompleted(false);
            if (todo.getIsHabit() == null)
                todo.setIsHabit(false);

            Todo savedTodo = todoRepository.save(todo);
            return new ResponseEntity<>(savedTodo, HttpStatus.CREATED);
        } catch (Exception e) {
            return new ResponseEntity<>(null, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    // Update todo
    @PutMapping("/{id}")
    public ResponseEntity<Todo> updateTodo(@PathVariable("id") String id, @RequestBody Todo todo,
            @RequestHeader("Authorization") String authHeader) {
        String userId = getUserIdFromToken(authHeader);
        Optional<Todo> todoData = todoRepository.findById(id);

        if (todoData.isPresent() && todoData.get().getUserId().equals(userId)) {
            Todo existingTodo = todoData.get();

            if (todo.getTitle() != null) {
                if (todo.getTitle().trim().isEmpty()) {
                    return new ResponseEntity<>(null, HttpStatus.BAD_REQUEST);
                }
                existingTodo.setTitle(todo.getTitle());
            }
            if (todo.getCompleted() != null)
                existingTodo.setCompleted(todo.getCompleted());
            if (todo.getColor() != null)
                existingTodo.setColor(todo.getColor());
            if (todo.getDueDate() != null)
                existingTodo.setDueDate(todo.getDueDate());
            if (todo.getCategory() != null)
                existingTodo.setCategory(todo.getCategory());
            if (todo.getHabitProgress() != null)
                existingTodo.setHabitProgress(todo.getHabitProgress());
            if (todo.getSubTodos() != null)
                existingTodo.setSubTodos(todo.getSubTodos());
            if (todo.getType() != null)
                existingTodo.setType(todo.getType());

            return new ResponseEntity<>(todoRepository.save(existingTodo), HttpStatus.OK);
        } else {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }
    }

    // Delete todo
    @DeleteMapping("/{id}")
    public ResponseEntity<HttpStatus> deleteTodo(@PathVariable("id") String id,
            @RequestHeader("Authorization") String authHeader) {
        try {
            String userId = getUserIdFromToken(authHeader);
            Optional<Todo> todoData = todoRepository.findById(id);

            if (todoData.isPresent() && todoData.get().getUserId().equals(userId)) {
                todoRepository.deleteById(id);
                return new ResponseEntity<>(HttpStatus.NO_CONTENT);
            }
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        } catch (Exception e) {
            return new ResponseEntity<>(HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}
