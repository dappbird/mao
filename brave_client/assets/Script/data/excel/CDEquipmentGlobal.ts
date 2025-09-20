import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDEquipmentGlobal {
	/**编号*/
	id,
	/**内容*/
	value,

	/**枚举数量*/
	EnumCount
}



export class CDEquipmentGlobal{
	/**编号*/
	public id: number;
	/**内容*/
	public value: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDEquipmentGlobal.id: return this.id;
			case E_CDEquipmentGlobal.value: return this.value;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDEquipmentGlobal.id: this.id = v; break;
			case E_CDEquipmentGlobal.value: this.value = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDEquipmentGlobal> = new HashMap<number, CDEquipmentGlobal>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDEquipmentGlobal[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDEquipmentGlobal();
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
	public static getData(id: number): CDEquipmentGlobal{
		return this.datas ? this.datas.get(id) : null;
	}
}
