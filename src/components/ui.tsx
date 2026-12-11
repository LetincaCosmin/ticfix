import type {ButtonHTMLAttributes,HTMLAttributes,ReactNode} from 'react';
import {LoaderCircle,X} from 'lucide-react';

export type ButtonVariant='primary'|'secondary'|'outline'|'ghost'|'destructive'|'icon';
export function Button({variant='primary',loading=false,className='',disabled,children,...props}:ButtonHTMLAttributes<HTMLButtonElement>&{variant?:ButtonVariant;loading?:boolean}){
 return <button {...props} className={`ui-button ui-button-${variant} ${variant==='primary'?'primary':variant==='icon'?'icon-button':variant==='outline'?'outline':''} ${className}`} disabled={disabled||loading} aria-busy={loading||undefined}>{loading&&<LoaderCircle className="ui-spinner" size={16} aria-hidden="true"/>}{children}</button>;
}
export function Panel({className='',...props}:HTMLAttributes<HTMLElement>){return <section {...props} className={`ui-panel ${className}`}/>;}
export function EmptyState({icon,heading,children,className=''}:{icon?:ReactNode;heading?:string;children:ReactNode;className?:string}){return <div className={`ui-empty ${className}`}>{icon&&<span className="ui-empty-icon" aria-hidden="true">{icon}</span>}{heading&&<h3>{heading}</h3>}<div>{children}</div></div>;}
export function Feedback({children,tone='neutral',className='',floating=false,onDismiss}:{children:ReactNode;tone?:'neutral'|'success'|'error'|'warning';className?:string;floating?:boolean;onDismiss?:()=>void}){return <p role={tone==='error'?'alert':'status'} className={`ui-feedback ui-feedback-${tone} ${floating?'ui-toast':''} ${className}`}>{children}{onDismiss&&<button type="button" className="icon-button" aria-label="Închide mesajul" onClick={onDismiss}><X size={16}/></button>}</p>;}
export function Skeleton({className=''}:{className?:string}){return <span aria-hidden="true" className={`ui-skeleton ${className}`}/>;}
export function DataTable({columns,rows,empty='Nu există înregistrări pentru selecția curentă.'}:{columns:string[];rows:ReactNode[][];empty?:string}){return rows.length?<div className="finance-table-wrap"><table className="finance-table"><thead><tr>{columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j} data-label={columns[j]}>{cell}</td>)}</tr>)}</tbody></table></div>:<EmptyState><p>{empty}</p></EmptyState>;}
