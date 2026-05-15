import { useState } from "react";
import { useCreateSupportTicket } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth-context";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2 } from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ContactSupportModal({ open, onOpenChange }: Props) {
  const { user } = useAuth();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const { mutateAsync: createTicket, isPending } = useCreateSupportTicket();

  const handleSubmit = async () => {
    if (!subject.trim() || !message.trim()) {
      toast({ title: "Please fill in all fields", variant: "destructive" });
      return;
    }
    if (!user) {
      toast({ title: "You must be logged in to submit a ticket", variant: "destructive" });
      return;
    }
    try {
      await createTicket({
        data: {
          userId: user.uid,
          userEmail: user.email ?? undefined,
          subject: subject.trim(),
          message: message.trim(),
        },
      });
      setSubmitted(true);
    } catch {
      toast({ title: "Error submitting ticket", description: "Please try again.", variant: "destructive" });
    }
  };

  const handleClose = (open: boolean) => {
    if (!open) {
      setSubject("");
      setMessage("");
      setSubmitted(false);
    }
    onOpenChange(open);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-mono uppercase tracking-tight">Contact Support</DialogTitle>
          <DialogDescription>
            Submit a support ticket and our team will get back to you.
          </DialogDescription>
        </DialogHeader>

        {submitted ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto" />
            <p className="font-bold text-lg tracking-tight">Ticket Submitted</p>
            <p className="text-sm text-muted-foreground">We have received your message and will respond as soon as possible.</p>
            <Button onClick={() => handleClose(false)} className="mt-2">Close</Button>
          </div>
        ) : (
          <>
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label>Subject</Label>
                <Input
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="Brief description of your issue"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Message</Label>
                <Textarea
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Describe your issue in detail..."
                  rows={5}
                />
              </div>
              {!user && (
                <p className="text-xs text-amber-400">You must be logged in to submit a support ticket.</p>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => handleClose(false)}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={isPending || !user}>
                {isPending ? "Submitting..." : "Submit Ticket"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
