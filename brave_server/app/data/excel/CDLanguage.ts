import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDLanguage {
	/**ID*/
	id,
	/**描述*/
	desc,

	/**枚举数量*/
	EnumCount
}



export class CDLanguage{
	/**ID*/
	public id: number;
	/**描述*/
	public desc: string;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDLanguage.id: return this.id;
			case E_CDLanguage.desc: return this.desc;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDLanguage.id: this.id = v; break;
			case E_CDLanguage.desc: this.desc = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDLanguage> = new HashMap<number, CDLanguage>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDLanguage[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDLanguage();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].desc = byte.readString();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDLanguage{
		return this.datas ? this.datas.get(id) : null;
	}
}
