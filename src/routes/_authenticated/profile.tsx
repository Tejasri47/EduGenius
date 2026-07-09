import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { ArrowLeft, Loader2, LogOut, Save, ShieldCheck, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { getMyProfile, updateMyProfile } from "@/lib/user.functions";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — EduGenie" }, { name: "robots", content: "noindex" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const qc = useQueryClient();
  const getProfile = useServerFn(getMyProfile);
  const updateProfile = useServerFn(updateMyProfile);
  const { data, isLoading } = useQuery({ queryKey: ["profile"], queryFn: () => getProfile() });
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState("");

  const initial = data?.profile;
  if (initial && name === "" && avatar === "") {
    if (initial.name) setName(initial.name);
    if (initial.avatar_url) setAvatar(initial.avatar_url);
  }

  const save = useMutation({
    mutationFn: () => updateProfile({ data: { name, avatar_url: avatar } }),
    onSuccess: () => {
      toast.success("Profile updated");
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to save"),
  });

  const signOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  return (
    <div className="min-h-screen bg-background px-4 py-8 md:px-10">
      <Toaster position="top-right" richColors />
      <div className="mx-auto max-w-3xl">
        <Link to="/dashboard" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Link>
        <h1 className="text-3xl font-bold tracking-tight">Your profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage your account details and preferences.</p>

        {isLoading ? (
          <div className="mt-8 flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-border bg-card p-6 shadow-soft md:col-span-1">
              <div className="flex flex-col items-center text-center">
                <div className="grid h-24 w-24 place-items-center overflow-hidden rounded-full gradient-brand text-white">
                  {avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatar} alt="Avatar" className="h-full w-full object-cover" />
                  ) : (
                    <UserIcon className="h-10 w-10" />
                  )}
                </div>
                <div className="mt-3 text-lg font-semibold">{name || "Unnamed"}</div>
                <div className="text-sm text-muted-foreground">{initial?.email}</div>
                {data?.roles?.includes("admin") && (
                  <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                    <ShieldCheck className="h-3 w-3" /> Admin
                  </div>
                )}
              </div>
            </div>

            <form
              className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-soft md:col-span-2"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate();
              }}
            >
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
              </div>
              <div className="space-y-1.5">
                <Label>Profile picture URL</Label>
                <Input value={avatar} onChange={(e) => setAvatar(e.target.value)} maxLength={1000} placeholder="https://…" />
                <p className="text-xs text-muted-foreground">Paste an image URL. Uploading files coming soon.</p>
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input value={initial?.email ?? ""} disabled />
              </div>
              <div className="flex gap-2 pt-2">
                <Button type="submit" disabled={save.isPending} className="gradient-brand text-white">
                  {save.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Save changes
                </Button>
                <Button type="button" variant="outline" onClick={signOut}>
                  <LogOut className="mr-2 h-4 w-4" /> Sign out
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
