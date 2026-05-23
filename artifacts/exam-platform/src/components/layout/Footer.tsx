import { useState } from "react";
import { Link } from "wouter";
import { BrainCircuit, Github, Twitter, Linkedin } from "lucide-react";
import { ContactSupportModal } from "@/components/ContactSupportModal";

export function Footer() {
  const [supportOpen, setSupportOpen] = useState(false);

  return (
    <>
      <footer className="w-full bg-background border-t border-border/40 py-12 md:py-16">
        <div className="container max-w-screen-2xl grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center space-x-2">
              <BrainCircuit className="h-6 w-6 text-primary" />
              <span className="font-bold text-lg tracking-tight">ExamAI</span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              The precision cockpit for serious Indian exam aspirants. Master
              your preparation with data-driven insights.
            </p>
            <div className="flex space-x-4 pt-2">
              <a
                href="#"
                className="text-muted-foreground hover:text-primary transition-colors"
                data-testid="link-twitter"
              >
                <Twitter className="h-4 w-4" />
                <span className="sr-only">Twitter</span>
              </a>
              <a
                href="#"
                className="text-muted-foreground hover:text-primary transition-colors"
                data-testid="link-github"
              >
                <Github className="h-4 w-4" />
                <span className="sr-only">GitHub</span>
              </a>
              <a
                href="#"
                className="text-muted-foreground hover:text-primary transition-colors"
                data-testid="link-linkedin"
              >
                <Linkedin className="h-4 w-4" />
                <span className="sr-only">LinkedIn</span>
              </a>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold tracking-wider uppercase">
              Platform
            </h4>
            <ul className="space-y-3 text-sm">
              <li>
                <Link
                  href="/exams"
                  className="text-muted-foreground hover:text-primary transition-colors"
                  data-testid="link-footer-exams"
                >
                  Exams
                </Link>
              </li>
              <li>
                <Link
                  href="/mock-tests"
                  className="text-muted-foreground hover:text-primary transition-colors"
                  data-testid="link-footer-mock-tests"
                >
                  Mock Tests
                </Link>
              </li>
              <li>
                <Link
                  href="/notes"
                  className="text-muted-foreground hover:text-primary transition-colors"
                  data-testid="link-footer-notes"
                >
                  Study Material
                </Link>
              </li>
              <li>
                <Link
                  href="/leaderboard"
                  className="text-muted-foreground hover:text-primary transition-colors"
                  data-testid="link-footer-leaderboard"
                >
                  Leaderboard
                </Link>
              </li>
              <li>
                <Link
                  href="/pricing"
                  className="text-muted-foreground hover:text-primary transition-colors"
                  data-testid="link-footer-pricing"
                >
                  Pricing
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold tracking-wider uppercase">
              Support
            </h4>
            <ul className="space-y-3 text-sm">
              <li>
                <a
                  href="/help-center"
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  Help Center
                </a>
              </li>

              <li>
                <a
                  href="/contact-us"
                  className="text-muted-foreground hover:text-primary transition-colors"
                >
                  Contact Us
                </a>
              </li>
              <li>
                <a
                  href="/system-status"
                  className="text-muted-foreground hover:text-primary transition-colors"
                  data-testid="link-footer-status"
                >
                  System Status
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold tracking-wider uppercase">
              Legal
            </h4>
            <ul className="space-y-3 text-sm">
              <li>
                <a
                  href="/privacy-policy"
                  className="text-muted-foreground hover:text-primary transition-colors"
                  data-testid="link-footer-privacy"
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  href="/terms-of-service"
                  className="text-muted-foreground hover:text-primary transition-colors"
                  data-testid="link-footer-terms"
                >
                  Terms of Service
                </a>
              </li>
              <li>
                <a
                  href="/refund-policy"
                  className="text-muted-foreground hover:text-primary transition-colors"
                  data-testid="link-footer-refunds"
                >
                  Refund Policy
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="container max-w-screen-2xl mt-12 pt-8 border-t border-border/40 text-xs text-muted-foreground flex flex-col md:flex-row justify-between items-center">
          <p data-testid="text-copyright">
            &copy; {new Date().getFullYear()} ExamAI Platform. All rights
            reserved.
          </p>
          <p className="mt-2 md:mt-0">Built for precision.</p>
        </div>
      </footer>

      <ContactSupportModal open={supportOpen} onOpenChange={setSupportOpen} />
    </>
  );
}
