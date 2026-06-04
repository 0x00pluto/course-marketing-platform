import { notFound } from "next/navigation";
import { getUsers } from "@/actions/course.actions";
import { auth } from "@/lib/auth";
import { UsersEditor } from "@/components/admin/users-editor";

export default async function AdminUsersPage() {
  const session = await auth();
  if (session!.user.role !== "admin") notFound();

  const users = (await getUsers()).map(({ id, email, name, role }) => ({
    id,
    email,
    name,
    role,
  }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">用户与角色管理</h1>
        <p className="text-sm text-muted-foreground">
          创建内部账号并分配角色（课程负责人 / 营销 / 销售 / 项目经理 / 运营 / 管理）
        </p>
      </div>
      <UsersEditor users={users} />
    </div>
  );
}
