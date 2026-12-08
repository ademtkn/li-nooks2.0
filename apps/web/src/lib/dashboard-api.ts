import { mockDashboardDaily } from "@/mocks/dashboard";
import { TeacherDashboardStats } from "@linooks/contracts";
import { api } from "./api";

/** Demo adapter. Replace this adapter when dashboard HTTP endpoints are connected. */
export const dashboardApi = {
  async teacher() {
    const [stats, classes, assignments] = await Promise.all([
      api.teacherStats(),
      api.classes(),
      api.assignments(),
    ]);
    return {
      stats: TeacherDashboardStats.parse({ ...stats, daily: mockDashboardDaily }),
      classes: classes.data,
      assignments: assignments.data,
    };
  },
};
