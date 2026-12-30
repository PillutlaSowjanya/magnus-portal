import * as React from 'react'
import { AlertCircle, Loader2, X } from 'lucide-react'
import { ApiError } from '@/lib/api'
import type {
  Department,
  Employee,
  EmployeePayload,
  EmploymentStatus,
  EmploymentType,
  Gender,
  JobRole,
} from '@/types/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

const SUGGESTED_SKILLS = [
  'Python',
  'FastAPI',
  'PostgreSQL',
  'React',
  'TypeScript',
  'Tailwind CSS',
  'Playwright',
  'Docker',
  'AWS',
  'SQL',
  'Figma',
]

interface EmployeeFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  employee: Employee | null
  departments: Department[]
  roles: JobRole[]
  onSubmit: (payload: EmployeePayload) => Promise<void>
}

export function EmployeeFormDialog({
  open,
  onOpenChange,
  employee,
  departments,
  roles,
  onSubmit,
}: EmployeeFormDialogProps) {
  const isEditing = Boolean(employee)
  const [firstName, setFirstName] = React.useState('')
  const [lastName, setLastName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [mobile, setMobile] = React.useState('')
  const [gender, setGender] = React.useState<Gender>('prefer_not_to_say')
  const [country, setCountry] = React.useState('')
  const [city, setCity] = React.useState('')
  const [address, setAddress] = React.useState('')
  const [status, setStatus] = React.useState<EmploymentStatus>('active')
  const [employmentType, setEmploymentType] = React.useState<EmploymentType>('full_time')
  const [hireDate, setHireDate] = React.useState(() => new Date().toISOString().slice(0, 10))
  const [salary, setSalary] = React.useState('85000')
  const [departmentId, setDepartmentId] = React.useState<string>('none')
  const [roleId, setRoleId] = React.useState<string>('none')
  const [skills, setSkills] = React.useState<string[]>([])
  const [skillInput, setSkillInput] = React.useState('')
  const [notes, setNotes] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  React.useEffect(() => {
    if (!open) return
    setError(null)
    if (employee) {
      setFirstName(employee.first_name)
      setLastName(employee.last_name)
      setEmail(employee.email)
      setMobile(employee.mobile)
      setGender(employee.gender)
      setCountry(employee.country)
      setCity(employee.city)
      setAddress(employee.address ?? '')
      setStatus(employee.status)
      setEmploymentType(employee.employment_type)
      setHireDate(employee.hire_date)
      setSalary(String(employee.salary))
      setDepartmentId(employee.department_id ?? 'none')
      setRoleId(employee.role_id ?? 'none')
      setSkills(employee.skills ?? [])
      setNotes(employee.notes ?? '')
    } else {
      setFirstName('')
      setLastName('')
      setEmail('')
      setMobile('')
      setGender('prefer_not_to_say')
      setCountry('')
      setCity('')
      setAddress('')
      setStatus('active')
      setEmploymentType('full_time')
      setHireDate(new Date().toISOString().slice(0, 10))
      setSalary('85000')
      setDepartmentId('none')
      setRoleId('none')
      setSkills([])
      setNotes('')
    }
    setSkillInput('')
  }, [open, employee])

  const filteredRoles = React.useMemo(() => {
    if (departmentId === 'none') return roles
    const matching = roles.filter((r) => r.department_id === departmentId)
    return matching.length > 0 ? matching : roles
  }, [roles, departmentId])

  const addSkill = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) return
    if (!skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      setSkills((prev) => [...prev, trimmed])
    }
    setSkillInput('')
  }

  const removeSkill = (skill: string) => {
    setSkills((prev) => prev.filter((item) => item !== skill))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSaving(true)
    try {
      await onSubmit({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        gender,
        country: country.trim(),
        city: city.trim(),
        address: address.trim() || null,
        status,
        employment_type: employmentType,
        hire_date: hireDate,
        salary: Number.parseFloat(salary) || 0,
        skills,
        notes: notes.trim() || null,
        department_id: departmentId === 'none' ? null : departmentId,
        role_id: roleId === 'none' ? null : roleId,
      })
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save employee record.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? `Edit ${employee?.full_name}` : 'Add New Employee'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? `Employee code: ${employee?.employee_code}`
              : 'An employee code (e.g. EMP-0021) is assigned automatically.'}
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/8 px-3 py-2 text-xs text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="emp-first-name">First name *</Label>
              <Input
                id="emp-first-name"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Aarav"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="emp-last-name">Last name *</Label>
              <Input
                id="emp-last-name"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Sharma"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="emp-email">Work email *</Label>
              <Input
                id="emp-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aarav@company.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="emp-mobile">Mobile *</Label>
              <Input
                id="emp-mobile"
                required
                minLength={7}
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+91-9876543210"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select value={departmentId} onValueChange={setDepartmentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Job role</Label>
              <Select value={roleId} onValueChange={setRoleId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {filteredRoles.map((role) => (
                    <SelectItem key={role.id} value={role.id}>
                      {role.title} ({role.level})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Gender</Label>
              <Select value={gender} onValueChange={(v) => setGender(v as Gender)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="non_binary">Non-binary</SelectItem>
                  <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as EmploymentStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="onboarding">Onboarding</SelectItem>
                  <SelectItem value="on_leave">On Leave</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Employment type</Label>
              <Select
                value={employmentType}
                onValueChange={(v) => setEmploymentType(v as EmploymentType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_time">Full Time</SelectItem>
                  <SelectItem value="part_time">Part Time</SelectItem>
                  <SelectItem value="contract">Contract</SelectItem>
                  <SelectItem value="intern">Intern</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="emp-hire-date">Hire date *</Label>
              <Input
                id="emp-hire-date"
                type="date"
                required
                value={hireDate}
                onChange={(e) => setHireDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="emp-salary">Annual salary (USD)</Label>
              <Input
                id="emp-salary"
                type="number"
                min="0"
                step="0.01"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="emp-country">Country *</Label>
              <Input
                id="emp-country"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="India"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="emp-city">City *</Label>
              <Input
                id="emp-city"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Hyderabad"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="emp-skills">Skills</Label>
            <div className="flex gap-2">
              <Input
                id="emp-skills"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault()
                    addSkill(skillInput)
                  }
                }}
                placeholder="Type a skill and press Enter"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => addSkill(skillInput)}
                className="shrink-0"
              >
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {skills.map((skill) => (
                <Badge key={skill} variant="default" className="gap-1 pr-1">
                  {skill}
                  <button
                    type="button"
                    onClick={() => removeSkill(skill)}
                    className="rounded-full p-0.5 hover:bg-primary/20 cursor-pointer"
                    aria-label={`Remove ${skill}`}
                  >
                    <X className="size-2.5" />
                  </button>
                </Badge>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1 pt-1">
              <span className="text-[10px] text-muted-foreground mr-1">Quick add:</span>
              {SUGGESTED_SKILLS.filter((s) => !skills.includes(s)).slice(0, 6).map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => addSkill(skill)}
                  className="rounded border border-dashed border-border px-1.5 py-0.5 text-[10px] text-muted-foreground hover:border-primary hover:text-primary cursor-pointer"
                >
                  + {skill}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="emp-address">Address</Label>
            <Input
              id="emp-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street address, suite, postal code"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="emp-notes">Notes</Label>
            <Textarea
              id="emp-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional HR or onboarding notes"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="size-4 animate-spin" />}
              {isEditing ? 'Save changes' : 'Create employee'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
