# Conversión de números para NestJS

Convierte una cantidad por llamada entre cifras, valores de JavaScript y palabras en inglés, español, catalán, euskera y gallego.

## Instalación

Instala el archivo generado con `npm install ./nestjs-number-words-0.1.0.tgz` en la aplicación NestJS. El paquete declara compatibilidad con NestJS 10 y 11 y se distribuye con tipos para TypeScript.

```ts
import { Injectable, Module } from '@nestjs/common';
import { NumberWordsModule, NumberWordsService } from 'nestjs-number-words';

@Injectable()
class ExampleService {
  constructor(private readonly numbers: NumberWordsService) {}

  examples() {
    return {
      fromDigits: this.numbers.parse('3.600.481,5'), // 3600481.5
      fromWords: this.numbers.parse('novecientos ochenta y cuatro'), // 984
      toWords: this.numbers.toWords(12.05, 'es'), // doce coma cero cinco
    };
  }
}

@Module({
  imports: [
    NumberWordsModule.forRoot({
      defaultFormat: 'decimal-comma',
      defaultLanguages: ['ca', 'es'],
    }),
  ],
  providers: [ExampleService],
})
export class AppModule {}
```

## Entradas y resultados

- `parse(texto, opciones?)` devuelve un `number`. Admite `3.600.481,5` y `3,600,481.5` y valida la posición de los separadores. Si ambas convenciones encajan, usa `defaultFormat`, que tiene el valor inicial `decimal-comma`. La opción `format` permite exigir una convención en una llamada.
- Para leer palabras, indica `languages` como código o lista en la llamada, o configura `defaultLanguages` en el módulo. Los códigos son `en`, `es`, `ca`, `eu` y `gl`. Se usa el primer idioma que interprete toda la entrada.
- `toWords(valor, idioma)` escribe cardinales con una forma por idioma y los decimales dígito a dígito. El lector admite esas formas, la escritura decimal agrupada como «doce coma veinticinco» y ceros iniciales. La escritura de cardinales en inglés sigue el estilo estadounidense.
- El rango comprende de `-Number.MAX_SAFE_INTEGER` a `Number.MAX_SAFE_INTEGER`. Los decimales siguen la precisión de `number`. Las entradas inválidas y las magnitudes fuera de rango producen `NumberConversionError`.

Ejecuta `npm install` y `npm test` en el código fuente para comprobar los ejemplos, los límites y la inyección en una aplicación NestJS.

