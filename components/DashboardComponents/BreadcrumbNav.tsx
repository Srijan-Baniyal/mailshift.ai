"use client";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";

interface BreadcrumbNavProps {
  currentCategory?: string;
}

const categoryNames: Record<string, string> = {
  inbox: "Inbox",
  unread: "Unread",
  sent: "Sent",
  drafts: "Drafts",
  spam: "Spam",
  trash: "Trash",
};

export default function BreadcrumbNav({ currentCategory }: BreadcrumbNavProps) {
  const router = useRouter();

  const handleNavTo = (category: string) => {
    router.push(`/dashboard?category=${category}`);
  };

  const categoryName = currentCategory ? categoryNames[currentCategory] || currentCategory : "Overview";

  return (
    <Breadcrumb className="p-4 bg-muted/50 rounded-lg">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link href="/dashboard" className="hover:text-primary transition-colors">
              Dashboard
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator>
          <ChevronRight className="h-4 w-4" />
        </BreadcrumbSeparator>
        <BreadcrumbItem>
          <BreadcrumbPage className="font-medium">
            {categoryName}
          </BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}