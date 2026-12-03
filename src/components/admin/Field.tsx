import type {InputHTMLAttributes} from 'react'
export default function Field({label,value,onChange,multiline=false,...props}:{label:string;value:string|number;onChange:(v:string)=>void;multiline?:boolean}&Omit<InputHTMLAttributes<HTMLInputElement>,'onChange'|'value'>) {
  return <label className="block text-xs font-medium text-muted">{label}{multiline?<textarea className="input mt-1 min-h-24" value={value} onChange={e=>onChange(e.target.value)} required={props.required} maxLength={4000}/>:<input {...props} className="input mt-1" value={value} onChange={e=>onChange(e.target.value)}/>}</label>
}
