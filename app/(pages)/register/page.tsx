import AuthLayout from "@/app/components/local/auth/AuthLayout";
import RegisterForm from "./registerForm";

export default function RegisterPage() {
  return (
    <AuthLayout title="Create your account" subtitle="Split your income between needs, wants and savings.">
      <RegisterForm />
    </AuthLayout>
  );
}
