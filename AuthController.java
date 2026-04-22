package in.sp.main.controller;

import jakarta.annotation.PostConstruct;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@CrossOrigin(origins = "*")
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final String ADMIN_USERNAME = "admin";
    private String ADMIN_PASSWORD;

    // 🔥 Generate password on startup
    @PostConstruct
    public void init() {
        ADMIN_PASSWORD = UUID.randomUUID().toString().replace("-", "").substring(0, 8);

        System.out.println("=================================");
        System.out.println(" ADMIN LOGIN CREDENTIALS ");
        System.out.println(" Username: " + ADMIN_USERNAME);
        System.out.println(" Password: " + ADMIN_PASSWORD);
        System.out.println("=================================");
    }

    @PostMapping("/login")
    public String login(@RequestBody Map<String, String> request) {

        String username = request.get("username");
        String password = request.get("password");

        if (ADMIN_USERNAME.equals(username) && ADMIN_PASSWORD.equals(password)) {
            return "SUCCESS";
        } else {
            throw new RuntimeException("Invalid credentials");
        }
    }
}
