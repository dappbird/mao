import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDLordGlobal {
	/**编号*/
	id,
	/**内容*/
	value,

	/**枚举数量*/
	EnumCount
}



export class CDLordGlobal{
	/**编号*/
	public id: number;
	/**内容*/
	public value: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDLordGlobal.id: return this.id;
			case E_CDLordGlobal.value: return this.value;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDLordGlobal.id: this.id = v; break;
			case E_CDLordGlobal.value: this.value = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDLordGlobal> = new HashMap<number, CDLordGlobal>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDLordGlobal[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDLordGlobal();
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
	public static getData(id: number): CDLordGlobal{
		return this.datas ? this.datas.get(id) : null;
	}
}
