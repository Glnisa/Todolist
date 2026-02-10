package com.todolist.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "todos")
public class Todo {

    @Id
    private String id;

    // Link to User
    private String userId;

    @jakarta.validation.constraints.NotBlank(message = "Title cannot be empty")
    private String title;

    private Boolean completed;

    // WEEKLY or FREE
    private String type;

    // Book, Movie, Exercise, General, Daily
    private String category;

    private LocalDateTime createdAt;

    private LocalDateTime dueDate;

    private String color;

    // Habit Tracking
    private Boolean isHabit;

    // Stores completion status for last 30 days
    private List<Boolean> habitProgress;

    // Sub-todos
    private List<SubTodo> subTodos;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SubTodo {
        private String id; // UUID or similar
        private String title;
        private Boolean completed;

        public SubTodo(String title) {
            this.id = java.util.UUID.randomUUID().toString();
            this.title = title;
            this.completed = false;
        }
    }

    // Default constructor help
    public Todo(String title, String userId) {
        this.title = title;
        this.userId = userId;
        this.completed = false;
        this.createdAt = LocalDateTime.now();
        this.type = "FREE";
        this.category = "General";
        this.isHabit = false;
        this.subTodos = new java.util.ArrayList<>();
    }
}
