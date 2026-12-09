import "server-only";

import { currentUser } from "./auth";
import { prisma } from "./prisma";

export type CourseWithAccess = {
  id: string;
  slug: string;
  title: string;
  description: string;
  pricePaise: number;
  enrolled: boolean;
  enrollmentStatus: string | null;
  enrollmentSource: string | null;
};

export async function getPublishedCoursesWithAccess() {
  const user = await currentUser();
  const courses = await prisma.course.findMany({
    where: { published: true },
    orderBy: { title: "asc" },
    include: { enrollments: user ? { where: { userId: user.id }, select: { status: true, source: true } } : false },
  });
  return {
    user,
    courses: courses.map((course) => {
      const enrollment = course.enrollments[0];
      return {
        id: course.id,
        slug: course.slug,
        title: course.title,
        description: course.description,
        pricePaise: course.pricePaise,
        enrolled: enrollment?.status === "active",
        enrollmentStatus: enrollment?.status ?? null,
        enrollmentSource: enrollment?.source ?? null,
      };
    }),
  };
}
