import { Byte } from '../../api/io/Byte';
import { HashMap } from '../../api/struct/HashMap';


export const enum E_CDSettingsMultil {
	/**ID*/
	id,
	/**名称Key*/
	name,
	/**表名*/
	table,

	/**枚举数量*/
	EnumCount
}



export class CDSettingsMultil{
	/**ID*/
	public id: number;
	/**名称Key*/
	public name: string;
	/**表名*/
	public table: number;


	/**获取属性值*/
	public getAttr(idx: number): any {
		switch(idx) { 
			default: return;
			case E_CDSettingsMultil.id: return this.id;
			case E_CDSettingsMultil.name: return this.name;
			case E_CDSettingsMultil.table: return this.table;
		}
	}



	/**设置属性值*/
	public setAttr(idx: number, v: any): void {
		switch(idx) { 
			default: break;
			case E_CDSettingsMultil.id: this.id = v; break;
			case E_CDSettingsMultil.name: this.name = v; break;
			case E_CDSettingsMultil.table: this.table = v; break;
		}
	}


	/**数据*/
	public static datas: HashMap<number, CDSettingsMultil> = new HashMap<number, CDSettingsMultil>();



	/**加载数据*/
	public static load(byte: Byte): void{
		const size = byte.readInt32();
		const list : CDSettingsMultil[] = [];
		let i :number;

		for (i = 0; i < size; i++) {
			list[i] = new CDSettingsMultil();
		}
		for (i = 0; i < size; i++) {
			list[i].id = byte.readInt32();
			this.datas.put(list[i].id, list[i]);
		}
		for (i = 0; i < size; i++) {
			list[i].name = byte.readString();
		}
		for (i = 0; i < size; i++) {
			list[i].table = byte.readInt32();
		}
	}


	/** 获取数据*/
	public static getData(id: number): CDSettingsMultil{
		return this.datas ? this.datas.get(id) : null;
	}
}
