import {Plus,Minus} from 'lucide-react';
export function FaqAccordion({items,name}){
 return <div className="faq-accordion">{items.map((item,i)=><details key={i} name={name}><summary><span>{item.title}</span><Plus size={18} className="faq-plus"/><Minus size={18} className="faq-minus"/></summary><div className="faq-answer"><p>{item.text}</p></div></details>)}</div>;
}
