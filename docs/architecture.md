# Arquitectura inicial

El motor recibe posiciones ensambladas y vectores de separación por pieza. El manifiesto de cada experiencia contiene los datos educativos. El componente de escena no conoce la cámara. Los controles mantienen el estado en React; Zustand queda disponible para cuando haya estado compartido entre escenas.

La cámara usa el eje Z como eje óptico, con el frente hacia +Z. Las dimensiones son unidades arbitrarias y las posiciones de desensamblaje ilustrativas, no tolerancias de fabricación.

La siguiente fase debe validar el orden óptico, modelar un iris de láminas con geometría realista, separar el chasis y las cubiertas y generar un modelo GLB con nombres, pivotes y escalas coherentes. No se deben presentar estas aproximaciones como ingeniería de precisión.

La identidad usa obsidiana, grafito, lima y marfil. Se prioriza el objeto sobre la interfaz, sin recursos externos necesarios.
