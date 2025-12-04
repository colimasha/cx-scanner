import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Settings as SettingsIcon, 
  Plus, 
  Trash2, 
  Edit2,
  Shield,
  FileType,
  FileWarning,
  Hash,
  Regex,
  Save,
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { CustomRule, InsertCustomRule } from "@shared/schema";

const ruleFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  type: z.enum(["file_type", "file_size", "file_name", "content_pattern"]),
  pattern: z.string().min(1, "Pattern is required"),
  severity: z.enum(["low", "medium", "high", "critical"]),
  action: z.enum(["flag", "quarantine", "block"]),
  enabled: z.boolean(),
});

type RuleFormValues = z.infer<typeof ruleFormSchema>;

function getRuleTypeIcon(type: string) {
  switch (type) {
    case "file_type":
      return <FileType className="h-4 w-4" />;
    case "file_size":
      return <FileWarning className="h-4 w-4" />;
    case "file_name":
      return <Hash className="h-4 w-4" />;
    case "content_pattern":
      return <Regex className="h-4 w-4" />;
    default:
      return <Shield className="h-4 w-4" />;
  }
}

function getRuleTypeLabel(type: string) {
  const labels: Record<string, string> = {
    file_type: "File Type",
    file_size: "File Size",
    file_name: "File Name",
    content_pattern: "Content Pattern",
  };
  return labels[type] || type;
}

function getSeverityBadge(severity: string) {
  const colors: Record<string, string> = {
    low: "bg-chart-4/10 text-chart-4",
    medium: "bg-chart-3/10 text-chart-3",
    high: "bg-destructive/20 text-destructive",
    critical: "bg-destructive text-destructive-foreground",
  };
  
  return (
    <Badge variant="secondary" className={colors[severity] || ""}>
      {severity.charAt(0).toUpperCase() + severity.slice(1)}
    </Badge>
  );
}

function getActionBadge(action: string) {
  const variants: Record<string, "secondary" | "destructive"> = {
    flag: "secondary",
    quarantine: "secondary",
    block: "destructive",
  };
  
  return (
    <Badge variant={variants[action] || "secondary"}>
      {action.charAt(0).toUpperCase() + action.slice(1)}
    </Badge>
  );
}

export default function Settings() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<CustomRule | null>(null);

  const { data: rules, isLoading } = useQuery<CustomRule[]>({
    queryKey: ["/api/rules"],
  });

  const form = useForm<RuleFormValues>({
    resolver: zodResolver(ruleFormSchema),
    defaultValues: {
      name: "",
      description: "",
      type: "file_type",
      pattern: "",
      severity: "medium",
      action: "flag",
      enabled: true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertCustomRule) => {
      return apiRequest("POST", "/api/rules", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rules"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      setIsDialogOpen(false);
      form.reset();
      toast({
        title: "Rule created",
        description: "The custom rule has been created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Failed to create rule",
        description: "Could not create the custom rule",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<CustomRule> }) => {
      return apiRequest("PATCH", `/api/rules/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rules"] });
      setIsDialogOpen(false);
      setEditingRule(null);
      form.reset();
      toast({
        title: "Rule updated",
        description: "The custom rule has been updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Failed to update rule",
        description: "Could not update the custom rule",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/rules/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rules"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Rule deleted",
        description: "The custom rule has been deleted",
      });
    },
    onError: () => {
      toast({
        title: "Failed to delete rule",
        description: "Could not delete the custom rule",
        variant: "destructive",
      });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      return apiRequest("PATCH", `/api/rules/${id}`, { enabled });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rules"] });
    },
    onError: () => {
      toast({
        title: "Failed to update rule",
        description: "Could not toggle the rule status",
        variant: "destructive",
      });
    },
  });

  const handleOpenDialog = (rule?: CustomRule) => {
    if (rule) {
      setEditingRule(rule);
      form.reset({
        name: rule.name,
        description: rule.description,
        type: rule.type,
        pattern: rule.pattern,
        severity: rule.severity,
        action: rule.action,
        enabled: rule.enabled,
      });
    } else {
      setEditingRule(null);
      form.reset({
        name: "",
        description: "",
        type: "file_type",
        pattern: "",
        severity: "medium",
        action: "flag",
        enabled: true,
      });
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = (values: RuleFormValues) => {
    if (editingRule) {
      updateMutation.mutate({ id: editingRule.id, data: values });
    } else {
      createMutation.mutate(values);
    }
  };

  return (
    <div className="flex-1 overflow-auto p-6 lg:p-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight" data-testid="text-page-title">
              Settings
            </h1>
            <p className="text-muted-foreground">
              Configure custom scanning rules and preferences
            </p>
          </div>
        </div>

        <Card data-testid="card-custom-rules">
          <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
            <div>
              <CardTitle>Custom Rules</CardTitle>
              <CardDescription>
                Define custom rules to detect specific file patterns, types, or content
              </CardDescription>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => handleOpenDialog()} data-testid="button-add-rule">
                  <Plus className="mr-2 h-4 w-4" />
                  Add Rule
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>
                    {editingRule ? "Edit Rule" : "Create Custom Rule"}
                  </DialogTitle>
                  <DialogDescription>
                    Define a custom rule to detect specific patterns in files
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g., Block executable files" 
                              {...field}
                              data-testid="input-rule-name"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Describe what this rule does..." 
                              {...field}
                              data-testid="input-rule-description"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="type"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Rule Type</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-rule-type">
                                  <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="file_type">File Type</SelectItem>
                                <SelectItem value="file_size">File Size</SelectItem>
                                <SelectItem value="file_name">File Name</SelectItem>
                                <SelectItem value="content_pattern">Content Pattern</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="severity"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Severity</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-rule-severity">
                                  <SelectValue placeholder="Select severity" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="critical">Critical</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="pattern"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Pattern</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g., .exe, .dll, >10MB, /password/i" 
                              {...field}
                              data-testid="input-rule-pattern"
                            />
                          </FormControl>
                          <FormDescription>
                            Enter a file extension, size limit, or regex pattern
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="action"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Action</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-rule-action">
                                <SelectValue placeholder="Select action" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="flag">Flag</SelectItem>
                              <SelectItem value="quarantine">Quarantine</SelectItem>
                              <SelectItem value="block">Block</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            What should happen when this rule matches
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="enabled"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between rounded-md border p-3">
                          <div>
                            <FormLabel className="font-normal">Enable Rule</FormLabel>
                            <FormDescription>
                              Rule will be applied during scans when enabled
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-rule-enabled"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <DialogFooter data-testid="dialog-footer-rule">
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setIsDialogOpen(false)}
                        data-testid="button-cancel-rule"
                        aria-label="Cancel"
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={createMutation.isPending || updateMutation.isPending}
                        data-testid="button-save-rule"
                        aria-label={editingRule ? "Update rule" : "Create rule"}
                      >
                        {(createMutation.isPending || updateMutation.isPending) ? (
                          <>
                            <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="mr-2 h-4 w-4" />
                            {editingRule ? "Update" : "Create"} Rule
                          </>
                        )}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex items-center gap-4 rounded-md border p-4">
                    <Skeleton className="h-10 w-10 rounded-md" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-48" />
                    </div>
                    <Skeleton className="h-6 w-16" />
                  </div>
                ))}
              </div>
            ) : rules && rules.length > 0 ? (
              <div className="space-y-3">
                {rules.map((rule) => (
                  <div 
                    key={rule.id}
                    className="flex items-center gap-4 rounded-md border p-4"
                    data-testid={`card-rule-${rule.id}`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted" data-testid={`icon-rule-${rule.id}`}>
                      {getRuleTypeIcon(rule.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium" data-testid={`text-rule-name-${rule.id}`}>
                          {rule.name}
                        </span>
                        <Badge variant="outline" data-testid={`badge-rule-type-${rule.id}`}>{getRuleTypeLabel(rule.type)}</Badge>
                        <span data-testid={`badge-rule-severity-${rule.id}`}>{getSeverityBadge(rule.severity)}</span>
                        <span data-testid={`badge-rule-action-${rule.id}`}>{getActionBadge(rule.action)}</span>
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground line-clamp-1" data-testid={`text-rule-description-${rule.id}`}>
                        {rule.description}
                      </p>
                      <p className="mt-1 font-mono text-xs text-muted-foreground" data-testid={`text-rule-pattern-${rule.id}`}>
                        Pattern: {rule.pattern}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={rule.enabled}
                        onCheckedChange={(enabled) => toggleMutation.mutate({ id: rule.id, enabled })}
                        data-testid={`switch-enable-${rule.id}`}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenDialog(rule)}
                        data-testid={`button-edit-${rule.id}`}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteMutation.mutate(rule.id)}
                        data-testid={`button-delete-${rule.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                  <SettingsIcon className="h-8 w-8 text-muted-foreground" />
                </div>
                <p className="text-lg font-medium">No custom rules</p>
                <p className="text-sm text-muted-foreground mb-4">
                  Create rules to detect specific file patterns
                </p>
                <Button onClick={() => handleOpenDialog()} data-testid="button-create-first-rule">
                  <Plus className="mr-2 h-4 w-4" />
                  Create First Rule
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card data-testid="card-scan-engine">
          <CardHeader>
            <CardTitle>Scan Engine</CardTitle>
            <CardDescription>
              Configure the scanning engine settings
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-md border p-4" data-testid="setting-clamav">
              <div>
                <p className="font-medium" data-testid="text-setting-clamav-title">ClamAV Integration</p>
                <p className="text-sm text-muted-foreground" data-testid="text-setting-clamav-desc">
                  Use ClamAV for virus and malware detection
                </p>
              </div>
              <Badge variant="secondary" className="bg-chart-2/10 text-chart-2" data-testid="badge-clamav-status">
                Active
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-md border p-4" data-testid="setting-rule-engine">
              <div>
                <p className="font-medium" data-testid="text-setting-rule-engine-title">Custom Rule Engine</p>
                <p className="text-sm text-muted-foreground" data-testid="text-setting-rule-engine-desc">
                  Apply custom rules during file scanning
                </p>
              </div>
              <Badge variant="secondary" className="bg-chart-2/10 text-chart-2" data-testid="badge-rule-engine-status">
                Active
              </Badge>
            </div>
            <div className="flex items-center justify-between rounded-md border p-4" data-testid="setting-auto-quarantine">
              <div>
                <p className="font-medium" data-testid="text-setting-auto-quarantine-title">Auto-Quarantine</p>
                <p className="text-sm text-muted-foreground" data-testid="text-setting-auto-quarantine-desc">
                  Automatically quarantine detected threats
                </p>
              </div>
              <Switch defaultChecked data-testid="switch-auto-quarantine" aria-label="Enable auto-quarantine" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
