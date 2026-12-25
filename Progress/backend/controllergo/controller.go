package main

import (
	"database/sql"
	"errors"
	"strings"
)

var ErrInvalidPassword = errors.New("Password salah.")
var ErrAccountSuspended = errors.New("Akun Anda sedang dinonaktifkan sementara oleh Admin.")

type AccountSuspendedError struct {
	Reason string
}

func (e *AccountSuspendedError) Error() string {
	if strings.TrimSpace(e.Reason) != "" {
		return "Akun Anda sedang dinonaktifkan sementara oleh Admin. Alasan: " + strings.TrimSpace(e.Reason)
	}
	return ErrAccountSuspended.Error()
}

func (e *AccountSuspendedError) Unwrap() error {
	return ErrAccountSuspended
}

type RegisterController struct{}

func NewRegisterController() *RegisterController {
	return &RegisterController{}
}

// RequestLogin belongs to UserController in the sequence diagram (3.2.3.2).
func (c *UserController) RequestLogin(emailOrUsername, passwordInput string) (UserInterface, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("UserController", "RequestLogin", "ERROR", "Koneksi database gagal untuk '%s': %v", emailOrUsername, err)
		return nil, err
	}

	query := `SELECT id_pengguna, username, email, password, role, is_premium,
                     COALESCE(is_active, 1), COALESCE(suspend_reason, '')
              FROM pengguna
              WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)`

	var (
		idPengguna    int
		username      string
		dbEmail       string
		dbPassword    string
		role          string
		isPremium     int
		isActive      int
		suspendReason string
	)

	err = conn.QueryRow(query, emailOrUsername, emailOrUsername).Scan(
		&idPengguna, &username, &dbEmail, &dbPassword, &role, &isPremium, &isActive, &suspendReason,
	)

	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("UserController", "RequestLogin", "NOT_FOUND", "Pengguna '%s' tidak ditemukan", emailOrUsername)
			return nil, nil
		}
		LogStatus("UserController", "RequestLogin", "ERROR", "Gagal query pengguna '%s': %v", emailOrUsername, err)
		return nil, err
	}

	if dbPassword != passwordInput {
		LogStatus("UserController", "RequestLogin", "FAILED", "Password tidak cocok untuk '%s'", emailOrUsername)
		return nil, ErrInvalidPassword
	}

	if isActive != 1 {
		LogStatus("UserController", "RequestLogin", "SUSPENDED", "Login ditolak untuk akun nonaktif '%s' (ID: %d)", username, idPengguna)
		return nil, &AccountSuspendedError{Reason: suspendReason}
	}

	var loggedInUser UserInterface

	switch role {
	case "Admin":
		admin := NewAdmin(username, dbEmail, dbPassword, idPengguna)
		admin.SetId(idPengguna)
		loggedInUser = admin
	case "Kreator":
		author := NewAuthor(username, dbEmail, dbPassword, "-")
		author.SetId(idPengguna)
		loggedInUser = author
	default:
		pembaca := NewPembaca(username, dbEmail, dbPassword)
		pembaca.SetId(idPengguna)
		if isPremium == 1 {
			pembaca.IsPremiumState = true
		}
		loggedInUser = pembaca
	}

	loggedInUser.Login(dbEmail, dbPassword)
	LogStatus("UserController", "RequestLogin", "SUCCESS", "Pengguna '%s' (ID: %d, Role: %s) berhasil login", username, idPengguna, role)
	return loggedInUser, nil
}

// RequestRegister belongs to RegisterController in the sequence diagram (3.2.3.1).
func (c *RegisterController) RequestRegister(username, email, password, role string) (bool, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("RegisterController", "RequestRegister", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}

	checkUserQuery := `SELECT id_pengguna FROM pengguna WHERE LOWER(username) = LOWER(?)`
	var existingId int
	err = conn.QueryRow(checkUserQuery, username).Scan(&existingId)
	if err == nil {
		LogStatus("RegisterController", "RequestRegister", "FAILED", "Nama pengguna '%s' sudah digunakan", username)
		return false, errors.New("Nama pengguna sudah digunakan.")
	} else if !errors.Is(err, sql.ErrNoRows) {
		LogStatus("RegisterController", "RequestRegister", "ERROR", "Gagal cek username '%s': %v", username, err)
		return false, err
	}

	checkEmailQuery := `SELECT id_pengguna FROM pengguna WHERE LOWER(email) = LOWER(?)`
	err = conn.QueryRow(checkEmailQuery, email).Scan(&existingId)
	if err == nil {
		LogStatus("RegisterController", "RequestRegister", "FAILED", "Email '%s' sudah terdaftar", email)
		return false, errors.New("Email sudah terdaftar.")
	} else if !errors.Is(err, sql.ErrNoRows) {
		LogStatus("RegisterController", "RequestRegister", "ERROR", "Gagal cek email '%s': %v", email, err)
		return false, err
	}

	finalRole := strings.TrimSpace(role)
	if finalRole == "" {
		finalRole = "Pembaca"
	}
	isPremium := 0

	pembacaBaru := NewPembaca(username, email, password)
	pembacaBaru.Register()

	insertQuery := `INSERT INTO pengguna (username, email, password, role, is_premium) VALUES (?, ?, ?, ?, ?)`
	res, err := conn.Exec(insertQuery, username, email, password, finalRole, isPremium)
	if err != nil {
		LogStatus("RegisterController", "RequestRegister", "ERROR", "Gagal insert pengguna '%s': %v", username, err)
		return false, err
	}

	affected, err := res.RowsAffected()
	if err != nil {
		LogStatus("RegisterController", "RequestRegister", "ERROR", "Gagal membaca affected rows: %v", err)
		return false, err
	}

	if affected > 0 {
		LogStatus("RegisterController", "RequestRegister", "SUCCESS", "Pengguna '%s' (%s, Role: %s) berhasil didaftarkan", username, email, finalRole)
		return true, nil
	}

	LogStatus("RegisterController", "RequestRegister", "FAILED", "Tidak ada baris yang tersimpan untuk '%s'", username)
	return false, nil
}

// LoginController is retained as a compatibility facade for older callers.
// The application itself wires RegisterController and UserController separately.
type LoginController struct {
	*UserController
	*RegisterController
}

func NewLoginController() *LoginController {
	return &LoginController{UserController: NewUserController(), RegisterController: NewRegisterController()}
}
