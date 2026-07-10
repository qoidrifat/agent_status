/**
 * Plugin Validator
 * Validates plugin metadata, code, and security
 */

import { PluginMetadata, PluginConfig } from "../core/plugin-interface";

export interface ValidationRule {
  name: string;
  description: string;
  severity: "error" | "warning" | "info";
  validate: (metadata: PluginMetadata, code?: string) => Promise<boolean>;
  message?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Array<{
    rule: string;
    message: string;
    severity: "error" | "warning" | "info";
  }>;
  warnings: Array<{
    rule: string;
    message: string;
  }>;
  score: number; // 0-100
}

export class PluginValidator {
  private rules: ValidationRule[] = [];

  constructor() {
    this.initializeDefaultRules();
  }

  /**
   * Validate plugin metadata and code
   */
  async validate(
    metadata: PluginMetadata,
    code?: string
  ): Promise<ValidationResult> {
    const errors: ValidationResult["errors"] = [];
    const warnings: ValidationResult["warnings"] = [];

    for (const rule of this.rules) {
      try {
        const isValid = await rule.validate(metadata, code);
        if (!isValid) {
          const error = {
            rule: rule.name,
            message: rule.message || `Validation failed: ${rule.description}`,
            severity: rule.severity,
          };

          if (rule.severity === "error") {
            errors.push(error);
          } else if (rule.severity === "warning") {
            warnings.push({
              rule: rule.name,
              message: error.message,
            });
          }
        }
      } catch (error) {
        errors.push({
          rule: rule.name,
          message: `Validation error: ${error}`,
          severity: "error",
        });
      }
    }

    // Calculate score
    const errorCount = errors.filter((e) => e.severity === "error").length;
    const warningCount = warnings.length;
    const score = Math.max(
      0,
      100 - (errorCount * 20 + warningCount * 5)
    );

    return {
      valid: errors.filter((e) => e.severity === "error").length === 0,
      errors,
      warnings,
      score,
    };
  }

  /**
   * Add custom validation rule
   */
  addRule(rule: ValidationRule): void {
    this.rules.push(rule);
  }

  /**
   * Remove validation rule
   */
  removeRule(ruleName: string): void {
    this.rules = this.rules.filter((r) => r.name !== ruleName);
  }

  /**
   * Get all rules
   */
  getRules(): ValidationRule[] {
    return [...this.rules];
  }

  /**
   * Initialize default validation rules
   */
  private initializeDefaultRules(): void {
    // Metadata validation rules
    this.addRule({
      name: "required-fields",
      description: "Check required metadata fields",
      severity: "error",
      validate: async (metadata) => {
        const required = ["id", "name", "version", "description", "author"];
        return required.every((field) => !!metadata[field as keyof PluginMetadata]);
      },
      message: "Plugin metadata is missing required fields",
    });

    this.addRule({
      name: "valid-id",
      description: "Validate plugin ID format",
      severity: "error",
      validate: async (metadata) => {
        return /^[a-z0-9-]+$/.test(metadata.id);
      },
      message: "Plugin ID must contain only lowercase letters, numbers, and hyphens",
    });

    this.addRule({
      name: "valid-version",
      description: "Validate version format (semver)",
      severity: "error",
      validate: async (metadata) => {
        return /^\d+\.\d+\.\d+/.test(metadata.version);
      },
      message: "Plugin version must follow semver format (e.g., 1.0.0)",
    });

    this.addRule({
      name: "valid-name",
      description: "Validate plugin name",
      severity: "warning",
      validate: async (metadata) => {
        return metadata.name.length >= 3 && metadata.name.length <= 50;
      },
      message: "Plugin name should be between 3 and 50 characters",
    });

    this.addRule({
      name: "valid-description",
      description: "Validate plugin description",
      severity: "warning",
      validate: async (metadata) => {
        return metadata.description.length >= 10 && metadata.description.length <= 200;
      },
      message: "Plugin description should be between 10 and 200 characters",
    });

    this.addRule({
      name: "valid-author",
      description: "Validate author information",
      severity: "warning",
      validate: async (metadata) => {
        return metadata.author.length >= 2;
      },
      message: "Author name should be at least 2 characters",
    });

    this.addRule({
      name: "valid-homepage",
      description: "Validate homepage URL",
      severity: "warning",
      validate: async (metadata) => {
        if (!metadata.homepage) return true;
        try {
          new URL(metadata.homepage);
          return true;
        } catch {
          return false;
        }
      },
      message: "Homepage must be a valid URL",
    });

    this.addRule({
      name: "valid-repository",
      description: "Validate repository URL",
      severity: "warning",
      validate: async (metadata) => {
        if (!metadata.repository) return true;
        try {
          new URL(metadata.repository);
          return true;
        } catch {
          return false;
        }
      },
      message: "Repository must be a valid URL",
    });

    this.addRule({
      name: "valid-license",
      description: "Check for license information",
      severity: "warning",
      validate: async (metadata) => {
        return !!metadata.license;
      },
      message: "Plugin should specify a license",
    });

    this.addRule({
      name: "valid-tags",
      description: "Validate plugin tags",
      severity: "info",
      validate: async (metadata) => {
        if (!metadata.tags) return true;
        return (
          metadata.tags.length > 0 &&
          metadata.tags.length <= 10 &&
          metadata.tags.every((tag) => tag.length >= 2 && tag.length <= 20)
        );
      },
      message: "Plugin should have 1-10 tags, each 2-20 characters",
    });

    // Code validation rules
    this.addRule({
      name: "no-eval",
      description: "Check for dangerous eval usage",
      severity: "error",
      validate: async (_metadata, code) => {
        if (!code) return true;
        return !(
          /\beval\s*\(/.test(code) ||
          /new\s+Function\s*\(/.test(code) ||
          /\bFunction\s*\(/.test(code) ||
          /globalThis\s*\.\s*eval/.test(code) ||
          /window\s*\[\s*['"]eval['"]\s*\]/.test(code)
        );
      },
      message: "Plugin code must not use eval() or Function() constructor",
    });

    this.addRule({
      name: "no-process-exit",
      description: "Check for process.exit usage",
      severity: "error",
      validate: async (_metadata, code) => {
        if (!code) return true;
        return !code.includes("process.exit");
      },
      message: "Plugin code must not call process.exit()",
    });

    this.addRule({
      name: "no-require-native",
      description: "Check for native module requires",
      severity: "warning",
      validate: async (_metadata, code) => {
        if (!code) return true;
        const nativeModules = ["child_process", "cluster", "dgram", "dns", "net"];
        return !nativeModules.some((mod) =>
          new RegExp(
            "require\\(\\s*['\\\"]" + mod + "['\\\"]|from\\s+['\\\"]" + mod + "['\\\"]"
          ).test(code)
        );
      },
      message: "Plugin should avoid requiring native modules for security",
    });
  }

  /**
   * Validate plugin configuration
   */
  validateConfig(config: PluginConfig): boolean {
    return typeof config.enabled === "boolean";
  }

  /**
   * Quick validation (metadata only)
   */
  async quickValidate(metadata: PluginMetadata): Promise<boolean> {
    const result = await this.validate(metadata);
    return result.valid;
  }

  /**
   * Get validation summary
   */
  async getValidationSummary(
    metadata: PluginMetadata,
    code?: string
  ): Promise<string> {
    const result = await this.validate(metadata, code);

    let summary = `Validation Score: ${result.score}/100\n`;
    summary += `Status: ${result.valid ? "✓ Valid" : "✗ Invalid"}\n\n`;

    if (result.errors.length > 0) {
      summary += "Errors:\n";
      result.errors.forEach((error) => {
        summary += `  - [${error.severity.toUpperCase()}] ${error.rule}: ${error.message}\n`;
      });
      summary += "\n";
    }

    if (result.warnings.length > 0) {
      summary += "Warnings:\n";
      result.warnings.forEach((warning) => {
        summary += `  - ${warning.rule}: ${warning.message}\n`;
      });
    }

    return summary;
  }
}
