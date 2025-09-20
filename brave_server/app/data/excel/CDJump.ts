import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDJump {
	/**id*/
	id,

	/**枚举数量*/
	EnumCount
}



export class CDJump{
	/**id*/
	public id: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDJump.id: return this.id;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDJump.id: this.id = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDJump> = new HashMap<number, CDJump>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDJump[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDJump();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDJump{
		return this.datas ? this.datas.get(id) : null;
	}
}
