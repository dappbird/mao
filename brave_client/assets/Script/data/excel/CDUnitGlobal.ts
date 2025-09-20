import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDUnitGlobal {
	/**编号*/
	id,
	/**内容*/
	value,

	/**枚举数量*/
	EnumCount
}



export class CDUnitGlobal{
	/**编号*/
	public id: number;
	/**内容*/
	public value: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDUnitGlobal.id: return this.id;
			case E_CDUnitGlobal.value: return this.value;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDUnitGlobal.id: this.id = v; break;
			case E_CDUnitGlobal.value: this.value = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDUnitGlobal> = new HashMap<number, CDUnitGlobal>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDUnitGlobal[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDUnitGlobal();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].value = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDUnitGlobal{
		return this.datas ? this.datas.get(id) : null;
	}
}
