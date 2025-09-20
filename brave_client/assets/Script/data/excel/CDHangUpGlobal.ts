import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDHangUpGlobal {
	/**id*/
	id,
	/**内容*/
	value,

	/**枚举数量*/
	EnumCount
}



export class CDHangUpGlobal{
	/**id*/
	public id: number;
	/**内容*/
	public value: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDHangUpGlobal.id: return this.id;
			case E_CDHangUpGlobal.value: return this.value;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDHangUpGlobal.id: this.id = v; break;
			case E_CDHangUpGlobal.value: this.value = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDHangUpGlobal> = new HashMap<number, CDHangUpGlobal>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDHangUpGlobal[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDHangUpGlobal();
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
	public static getData(id: number): CDHangUpGlobal{
		return this.datas ? this.datas.get(id) : null;
	}
}
