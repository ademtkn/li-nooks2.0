import {
  mockAssignments,
  mockClasses,
  mockHome,
  mockLogin,
  mockSchoolStats,
  mockTeacherStats,
  mockUpgradeOptions,
} from "@/mocks/data";
/**
 * Ekranların tek veri kapısı. Her cevap sözleşme şemasından geçer; API hazır
 * olduğunda yalnızca buradaki gövdeler `fetch` ile değişir.
 */
import {
  Assignment,
  ClassRoom,
  HomePayload,
  LoginRequest,
  LoginResponse,
  SchoolStats,
  TeacherDashboardStats,
  UpgradeOptions,
  listResponse,
} from "@linooks/contracts";

export const api = {
  async login(input: LoginRequest, role: "teacher" | "deputy" | "parent") {
    const { username } = LoginRequest.parse(input);
    return LoginResponse.parse(mockLogin(username, role));
  },
  /**
   * Sözleşmede öğrenci (şifre kartı) oturumu henüz yok: `Role` içinde çocuk rolü
   * bulunmuyor. Girdi doğrulanır, oturum açılmış gibi davranılır.
   */
  async studentLogin(input: LoginRequest) {
    LoginRequest.parse(input);
  },
  async home(titles: Parameters<typeof mockHome>[0]) {
    return HomePayload.parse(mockHome(titles));
  },
  async classes() {
    return listResponse(ClassRoom).parse(mockClasses);
  },
  async assignments() {
    return listResponse(Assignment).parse(mockAssignments);
  },
  async teacherStats() {
    return TeacherDashboardStats.parse(mockTeacherStats);
  },
  async schoolStats() {
    return SchoolStats.parse(mockSchoolStats);
  },
  async upgradeOptions(names: Parameters<typeof mockUpgradeOptions>[0]) {
    return UpgradeOptions.parse(mockUpgradeOptions(names));
  },
};
