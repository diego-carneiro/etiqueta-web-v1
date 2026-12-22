import { useState } from "react";
import LoginScreen from "@/components/LoginScreen";
import WaitingApproval from "@/components/WaitingApproval";

export default function SignInPage() {
  const [isWaitingApproval, setIsWaitingApproval] = useState(false);

  if (isWaitingApproval) {
    return <WaitingApproval onBack={() => setIsWaitingApproval(false)} />;
  }

  return <LoginScreen onWaitingApproval={() => setIsWaitingApproval(true)} />;
}
