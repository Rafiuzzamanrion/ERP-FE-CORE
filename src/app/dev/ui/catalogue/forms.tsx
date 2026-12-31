"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { LuSearch } from "react-icons/lu";
import { z } from "zod";

import { PictureAvatar } from "@/components/shared/avatar-with-name";
import { DatePicker } from "@/components/shared/date-picker";
import { FilterBar } from "@/components/shared/filter-bar";
import { FormAlert } from "@/components/shared/form/form-alert";
import { FormCheckbox } from "@/components/shared/form/form-checkbox";
import { FormCheckboxGroup } from "@/components/shared/form/form-checkbox-group";
import { FormCode } from "@/components/shared/form/form-code";
import { FormCombobox } from "@/components/shared/form/form-combobox";
import { FormDatePicker } from "@/components/shared/form/form-date-picker";
import { FormInput } from "@/components/shared/form/form-input";
import { FormMultiSelect } from "@/components/shared/form/form-multi-select";
import { FormPerson } from "@/components/shared/form/form-person";
import { FormPhone } from "@/components/shared/form/form-phone";
import { FormSelect } from "@/components/shared/form/form-select";
import { FormSwitch } from "@/components/shared/form/form-switch";
import { FormTextarea } from "@/components/shared/form/form-textarea";
import { FormTimezone } from "@/components/shared/form/form-timezone";
import { SearchInput } from "@/components/shared/search-input";
import { FileDropzone } from "@/components/shared/upload/file-dropzone";
import { ImageUpload } from "@/components/shared/upload/image-upload";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

import { Demo, FOCUSED, Group, Pair, State } from "./parts";

const modules = [
  { value: "hrm", label: "Human resources", hint: "Staff and leave" },
  { value: "crm", label: "Customer relations" },
  { value: "pos", label: "Point of sale", disabled: true },
];

const departments = [
  { value: "hr", label: "Human resources" },
  { value: "sales", label: "Sales" },
];

const people = [
  { id: "1", name: "Sadia Karim" },
  { id: "2", name: "Rahim Uddin" },
];

const states = [
  { name: "Rest", props: {} },
  { name: "Focus", props: { className: FOCUSED } },
  { name: "Invalid", props: { "aria-invalid": true } },
  { name: "Disabled", props: { disabled: true } },
];

const schema = z.object({
  name: z.string().min(1, { error: "Fill this in" }),
  password: z.string().min(10, { error: "Use at least 10 characters" }),
  department: z.string().min(1, { error: "Choose one" }),
  phone: z.string().min(1, { error: "Fill this in" }),
  joined: z.string().min(1, { error: "Pick a date" }),
  module: z.string(),
  timezone: z.string(),
  about: z.string().min(1, { error: "Write a line" }),
  modules: z.array(z.string()).min(1, { error: "Choose at least one" }),
  branches: z.array(z.string()).min(1, { error: "Choose at least one" }),
  delegate: z.string().min(1, { error: "Choose one" }),
  terms: z.boolean().refine((value) => value, { error: "Accept to continue" }),
  alerts: z.boolean(),
});

/** Every Form component. The second copy is checked at once, to show the errors. */
function FormDemo({ isChecked = false }: { isChecked?: boolean }) {
  const { control, handleSubmit, trigger } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      password: "",
      department: "",
      phone: "",
      joined: "",
      module: "hrm",
      timezone: "Asia/Dhaka",
      about: "",
      modules: isChecked ? [] : ["hrm"],
      branches: isChecked ? [] : ["hr", "sales"],
      delegate: "",
      terms: false,
      alerts: true,
    },
  });
  useEffect(() => {
    if (isChecked) void trigger();
  }, [isChecked, trigger]);
  return (
    <form
      onSubmit={handleSubmit(() => toast.success("Saved"))}
      noValidate
      aria-label={isChecked ? "Form with errors" : "Example form"}
      className="w-full"
    >
      <FieldGroup className="gap-5">
        {isChecked ? (
          <FormAlert message="An error that belongs to no field." />
        ) : null}
        <FormInput control={control} name="name" label="Name" required />
        <FormInput
          control={control}
          name="password"
          type="password"
          label="Password"
          hint="At least 10 characters"
          autoComplete="new-password"
          required
        />
        <FormSelect
          control={control}
          name="department"
          label="Department"
          placeholder="Choose a department"
          options={departments}
          required
        />
        <FormPhone control={control} name="phone" label="Phone number" />
        <FormDatePicker
          control={control}
          name="joined"
          label="Joining date"
          required
        />
        <FormCombobox
          control={control}
          name="module"
          label="Module"
          options={modules}
        />
        <FormTimezone control={control} name="timezone" label="Time zone" />
        <FormTextarea control={control} name="about" label="About" />
        <FormCheckboxGroup
          control={control}
          name="modules"
          label="Modules"
          options={modules}
        />
        <FormMultiSelect
          control={control}
          name="branches"
          label="Departments"
          emptyLabel="All departments"
          options={departments}
        />
        <FormPerson
          control={control}
          name="delegate"
          label="Approves instead"
          people={people}
          isLoading={false}
          onSearch={() => undefined}
          searchLabel="Search people"
          required
        />
        <FormCheckbox
          control={control}
          name="terms"
          label="I accept the terms"
          required
        />
        <FormSwitch
          control={control}
          name="alerts"
          label="Email alerts"
          hint="At most one a day"
        />
        <Button type="submit" className="self-start">
          Save
        </Button>
      </FieldGroup>
    </form>
  );
}

function CodeDemo({ isChecking = false }: { isChecking?: boolean }) {
  return (
    <InputOTP
      aria-label={isChecking ? "Code, being checked" : "Code"}
      maxLength={6}
      value="123456"
      onChange={() => undefined}
      disabled={isChecking}
      pushPasswordManagerStrategy="none"
    >
      <InputOTPGroup>
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <InputOTPSlot key={index} index={index} />
        ))}
      </InputOTPGroup>
    </InputOTP>
  );
}

function EmptyCodeDemo() {
  const { control } = useForm({ defaultValues: { code: "" } });
  return (
    <FormCode
      control={control}
      name="code"
      label="6-digit code"
      autoFocus={false}
    />
  );
}

const pretend = async () => {
  toast.success("Saved");
  return true;
};

export function Forms() {
  const [search, setSearch] = useState("Rahim");
  const [day, setDay] = useState("2026-12-22");
  const [file, setFile] = useState<File | null>(null);
  const [filter, setFilter] = useState<Record<string, string>>({
    status: "active",
  });
  return (
    <Group
      id="forms"
      title="Forms"
      description="Every field is 36 px high. Focus, invalid and disabled look the same everywhere."
    >
      <Demo name="ui/input" className="grid sm:grid-cols-3">
        {states.map(({ name, props }) => (
          <State key={name} name={name}>
            <Input
              aria-label={`Input, ${name}`}
              placeholder="Name"
              {...props}
            />
          </State>
        ))}
        <State name="Read-only">
          <Input aria-label="Input, read-only" readOnly value="EMP-0042" />
        </State>
        <State name="Loading">
          <Skeleton className="h-9 w-full" />
        </State>
      </Demo>
      <Demo name="ui/input-group" className="grid sm:grid-cols-3">
        {states.map(({ name, props }) => (
          <State key={name} name={name}>
            <InputGroup className={props.className}>
              <InputGroupAddon>
                <LuSearch aria-hidden />
              </InputGroupAddon>
              <InputGroupInput
                {...props}
                className={undefined}
                aria-label={`Group, ${name}`}
                placeholder="Search"
              />
            </InputGroup>
          </State>
        ))}
        <State name="Read-only">
          <InputGroup>
            <InputGroupAddon>+880</InputGroupAddon>
            <InputGroupInput
              aria-label="Group, read-only"
              readOnly
              value="1712 345678"
            />
          </InputGroup>
        </State>
      </Demo>
      <Pair>
        <Demo name="ui/select" className="grid sm:grid-cols-2">
          {states.map(({ name, props: { disabled, className, ...props } }) => (
            <State key={name} name={name}>
              <Select disabled={disabled} defaultValue="hr">
                <SelectTrigger
                  aria-label={`Select, ${name}`}
                  className={cn("w-full", className)}
                  {...props}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {departments.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </State>
          ))}
        </Demo>
        <Demo name="shared/date-picker" className="grid sm:grid-cols-2">
          {states.map(({ name, props: { className, ...props } }) => (
            <State key={name} name={name}>
              <DatePicker
                aria-label={`Date, ${name}`}
                value={name === "Rest" ? "" : day}
                onChange={setDay}
                className={cn("w-full", className)}
                {...props}
              />
            </State>
          ))}
        </Demo>
        <Demo name="ui/textarea" className="grid sm:grid-cols-2">
          {states.map(({ name, props }) => (
            <State key={name} name={name}>
              <Textarea
                aria-label={`Textarea, ${name}`}
                placeholder="About"
                {...props}
              />
            </State>
          ))}
          <State name="Read-only">
            <Textarea
              aria-label="Textarea, read-only"
              readOnly
              value="Cannot be changed."
            />
          </State>
        </Demo>
        <Demo name="ui/checkbox, ui/radio-group, ui/switch, ui/label">
          {states.map(({ name, props }) => (
            <State key={name} name={name} className="space-y-3">
              <div className="flex gap-3">
                <Checkbox aria-label={`Tick, ${name}`} {...props} />
                <Checkbox
                  aria-label={`Ticked, ${name}`}
                  defaultChecked
                  {...props}
                />
                <Checkbox
                  aria-label={`Partly ticked, ${name}`}
                  checked="indeterminate"
                  {...props}
                />
              </div>
              <RadioGroup
                defaultValue="b"
                className="flex"
                aria-label={`Radio, ${name}`}
              >
                <RadioGroupItem value="a" aria-label="First" {...props} />
                <RadioGroupItem value="b" aria-label="Second" {...props} />
              </RadioGroup>
              <div className="flex gap-3">
                <Switch aria-label={`Switch, ${name}`} {...props} />
                <Switch
                  aria-label={`Switch on, ${name}`}
                  defaultChecked
                  {...props}
                />
              </div>
            </State>
          ))}
          <State name="Label">
            <Label htmlFor="kit-label">
              <Checkbox id="kit-label" /> With a label
            </Label>
          </State>
          <State name="Small switch">
            <Switch size="sm" aria-label="Small switch" defaultChecked />
          </State>
        </Demo>
        <Demo name="ui/input-otp, shared/form/form-code" className="flex-col">
          <EmptyCodeDemo />
          <State name="Filled">
            <CodeDemo />
          </State>
          <State name="Disabled, while the code is checked">
            <CodeDemo isChecking />
          </State>
        </Demo>
        <Demo name="ui/calendar">
          <Calendar
            mode="single"
            captionLayout="dropdown"
            today={new Date(2026, 11, 10)}
            defaultMonth={new Date(2026, 11, 1)}
            selected={new Date(2026, 11, 22)}
            disabled={{ dayOfWeek: [5] }}
          />
        </Demo>
        <Demo name="ui/field">
          <FieldGroup className="gap-5">
            <Field>
              <FieldLabel htmlFor="kit-field">Label</FieldLabel>
              <Input id="kit-field" />
              <FieldDescription>A line of help.</FieldDescription>
            </Field>
            <FieldSeparator>or</FieldSeparator>
            <Field data-disabled>
              <FieldLabel htmlFor="kit-field-off">Disabled</FieldLabel>
              <Input id="kit-field-off" disabled />
            </Field>
          </FieldGroup>
        </Demo>
        <Demo
          name="shared/search-input, shared/filter-bar"
          className="flex-col"
        >
          <SearchInput
            value={search}
            onSearch={setSearch}
            label="Search people"
          />
          <FilterBar
            values={filter}
            onChange={(changes) =>
              setFilter((all) =>
                Object.fromEntries(
                  Object.entries({ ...all, ...changes }).flatMap(
                    ([key, value]) => (value ? [[key, value]] : [])
                  )
                )
              )
            }
            searchLabel="Search the list"
            filters={[
              {
                key: "status",
                label: "Status",
                options: [
                  { value: "active", label: "Active" },
                  { value: "deactivated", label: "Deactivated" },
                ],
              },
              { key: "from", label: "From" },
            ]}
          />
        </Demo>
        <Demo
          name="shared/upload/file-dropzone, shared/upload/image-upload"
          className="flex-col items-stretch"
        >
          <State name="Rest">
            <FileDropzone
              label="Upload a photo"
              value={file}
              onChange={setFile}
            />
          </State>
          <State name="Hover, or a file above it">
            <FileDropzone
              label="Upload, hovered"
              value={null}
              onChange={setFile}
              className="border-brand bg-brand-soft"
            />
          </State>
          <State name="Disabled">
            <FileDropzone
              label="Upload, off"
              value={null}
              onChange={setFile}
              disabled
            />
          </State>
          <ImageUpload
            label="Upload a logo"
            preview={<PictureAvatar name="Dev Company" imageUrl={null} />}
            hasImage
            onSave={pretend}
            onRemove={pretend}
          />
        </Demo>
      </Pair>
      <Pair>
        <Demo name="shared/form">
          <FormDemo />
        </Demo>
        <Demo name="shared/form, with errors">
          <FormDemo isChecked />
        </Demo>
      </Pair>
    </Group>
  );
}
